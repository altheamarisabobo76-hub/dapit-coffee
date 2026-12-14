package com.dapitcoffee.service;

import com.dapitcoffee.dto.ApiDtos.*;
import com.dapitcoffee.dto.DtoMapper;
import com.dapitcoffee.entity.*;
import com.dapitcoffee.exception.ApiException;
import com.dapitcoffee.messaging.EventPublisher;
import com.dapitcoffee.messaging.NotificationEvent;
import com.dapitcoffee.repository.*;
import com.dapitcoffee.security.CurrentUserService;
import com.dapitcoffee.security.Roles;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.Resource;
import org.springframework.core.io.UrlResource;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.math.BigDecimal;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.nio.file.StandardCopyOption;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Locale;
import java.util.Set;
import java.util.UUID;

@Service
public class PaymentService {

    private final PaymentRepository paymentRepository;
    private final PaymentVerificationRepository verificationRepository;
    private final OrderRepository orderRepository;
    private final UserRepository userRepository;
    private final DtoMapper mapper;
    private final CurrentUserService currentUserService;
    private final EventPublisher eventPublisher;
    private final ActivityLogService activityLogService;
    private final String proofDirectory;

    private static final long MAX_PROOF_BYTES = 5L * 1024 * 1024;
    private static final Set<String> ALLOWED_PROOF_TYPES = Set.of(
            "image/jpeg", "image/jpg", "image/png", "image/webp", "application/pdf");

    public PaymentService(PaymentRepository paymentRepository,
                          PaymentVerificationRepository verificationRepository,
                          OrderRepository orderRepository,
                          UserRepository userRepository,
                          DtoMapper mapper,
                          CurrentUserService currentUserService,
                          EventPublisher eventPublisher,
                          ActivityLogService activityLogService,
                          @Value("${app.uploads.payment-proofs:uploads/payment-proofs}") String proofDirectory) {
        this.paymentRepository = paymentRepository;
        this.verificationRepository = verificationRepository;
        this.orderRepository = orderRepository;
        this.userRepository = userRepository;
        this.mapper = mapper;
        this.currentUserService = currentUserService;
        this.eventPublisher = eventPublisher;
        this.activityLogService = activityLogService;
        this.proofDirectory = proofDirectory;
    }

    // ----------------------------------------------------------- GCASH SUBMISSION
    @Transactional
    public PaymentResponse submitGcash(GcashSubmitRequest request) {
        User customer = currentUserService.requireUser();
        Order order = orderRepository.findDetailedById(request.orderId())
                .orElseThrow(() -> ApiException.notFound("Order not found."));
        if (!order.getCustomer().getId().equals(customer.getId())) {
            throw ApiException.forbidden("You can only submit payment for your own order.");
        }
        Payment payment = paymentRepository.findByOrder_Id(order.getId())
                .orElseThrow(() -> ApiException.notFound("Payment record not found for this order."));
        if (payment.getMethod() != PaymentMethod.GCASH) {
            throw ApiException.badRequest("This order is not set up for GCash payment.");
        }
        if (payment.getStatus() == PaymentStatus.PAID) {
            throw ApiException.conflict("This order has already been paid.");
        }
        if (payment.getStatus() == PaymentStatus.PENDING_VERIFICATION) {
            throw ApiException.conflict("Your GCash reference is already pending verification.");
        }
        if (payment.getStatus() == PaymentStatus.REFUNDED) {
            throw ApiException.conflict("This payment has already been refunded.");
        }
        if (request.submittedAmount().compareTo(payment.getExpectedAmount()) != 0) {
            throw ApiException.badRequest("Submitted amount must match the order total of PHP "
                    + payment.getExpectedAmount().toPlainString() + ".");
        }
        String reference = request.gcashReference().trim();
        paymentRepository.findByGcashReferenceIgnoreCase(reference)
                .filter(existing -> !existing.getId().equals(payment.getId()))
                .ifPresent(existing -> {
                    throw ApiException.conflict("That GCash reference ID has already been used. Each reference can only verify one payment.");
                });

        payment.setGcashReference(reference);
        payment.setSubmittedAmount(request.submittedAmount());
        payment.setStatus(PaymentStatus.PENDING_VERIFICATION);
        payment.setSubmittedAt(LocalDateTime.now());
        payment.setRejectionReason(null);
        payment.setVerifiedAt(null);
        payment.setVerifiedBy(null);
        paymentRepository.save(payment);

        order.setPaymentStatus(PaymentStatus.PENDING_VERIFICATION);
        orderRepository.save(order);

        notifyCustomer(customer.getId(), "Payment verification pending",
                "We received GCash reference " + reference + " for order " + order.getReference()
                        + ". Our staff will verify it against the shop transaction records.",
                "PAYMENT");
        notifyStaff("New GCash payment submission",
                customer.getFullName() + " submitted GCash reference " + reference + " for order "
                        + order.getReference() + " (PHP " + payment.getExpectedAmount() + ").",
                "/staff/payments");
        activityLogService.log(customer, "GCASH_SUBMITTED",
                "Submitted GCash reference " + reference + " for " + order.getReference());
        return mapper.payment(payment);
    }

    // --------------------------------------------------------- PROOF OF PAYMENT
    @Transactional
    public PaymentResponse uploadProof(Long paymentId, MultipartFile file) {
        User customer = currentUserService.requireUser();
        Payment payment = paymentRepository.findDetailedById(paymentId)
                .orElseThrow(() -> ApiException.notFound("Payment not found."));
        if (!payment.getCustomer().getId().equals(customer.getId())) {
            throw ApiException.forbidden("You can only upload proof for your own payment.");
        }
        if (payment.getMethod() != PaymentMethod.GCASH) {
            throw ApiException.badRequest("Payment proof is only required for GCash payments.");
        }
        if (payment.getStatus() == PaymentStatus.PAID || payment.getStatus() == PaymentStatus.REFUNDED) {
            throw ApiException.conflict("This payment can no longer accept a new proof of payment.");
        }
        if (file == null || file.isEmpty()) {
            throw ApiException.badRequest("Please choose a proof of payment image or PDF.");
        }
        if (file.getSize() > MAX_PROOF_BYTES) {
            throw ApiException.badRequest("Proof of payment must be 5 MB or smaller.");
        }
        String contentType = file.getContentType() == null ? "" : file.getContentType().toLowerCase(Locale.ROOT);
        if (!ALLOWED_PROOF_TYPES.contains(contentType)) {
            throw ApiException.badRequest("Proof of payment must be a JPG, PNG, WEBP image or a PDF file.");
        }
        String extension = switch (contentType) {
            case "image/png" -> ".png";
            case "image/webp" -> ".webp";
            case "application/pdf" -> ".pdf";
            default -> ".jpg";
        };
        String originalName = file.getOriginalFilename();
        if (originalName == null || originalName.isBlank()) {
            originalName = "GCash payment proof" + extension;
        }
        originalName = Paths.get(originalName).getFileName().toString();
        if (originalName.length() > 255) {
            originalName = originalName.substring(originalName.length() - 255);
        }
        try {
            Path directory = Paths.get(proofDirectory).toAbsolutePath().normalize();
            Files.createDirectories(directory);
            String storedName = "payment-" + paymentId + "-" + UUID.randomUUID() + extension;
            Path target = directory.resolve(storedName).normalize();
            if (!target.startsWith(directory)) {
                throw ApiException.badRequest("Invalid proof file name.");
            }
            try (var stream = file.getInputStream()) {
                Files.copy(stream, target, StandardCopyOption.REPLACE_EXISTING);
            }
            deleteProofFile(payment.getProofStoragePath());
            payment.setProofFileName(originalName);
            payment.setProofContentType(contentType);
            payment.setProofStoragePath(target.toString());
            payment.setProofUploadedAt(LocalDateTime.now());
            paymentRepository.save(payment);
        } catch (IOException ex) {
            throw new ApiException(org.springframework.http.HttpStatus.INTERNAL_SERVER_ERROR,
                    "We could not save your proof of payment. Please try again.");
        }

        notifyStaff("GCash proof of payment uploaded",
                customer.getFullName() + " uploaded a proof of payment for order "
                        + payment.getOrder().getReference() + ". Please verify the reference and the receipt.",
                "/staff/payments");
        activityLogService.log(customer, "PAYMENT_PROOF_UPLOADED",
                "Uploaded proof of payment for " + payment.getOrder().getReference());
        return mapper.payment(payment);
    }

    @Transactional(readOnly = true)
    public PaymentProof loadProof(Long paymentId) {
        User user = currentUserService.requireUser();
        Payment payment = paymentRepository.findDetailedById(paymentId)
                .orElseThrow(() -> ApiException.notFound("Payment not found."));
        boolean staff = Roles.isStaff(user.getRoleName());
        if (!staff && !payment.getCustomer().getId().equals(user.getId())) {
            throw ApiException.forbidden("You do not have access to this proof of payment.");
        }
        if (payment.getProofStoragePath() == null) {
            throw ApiException.notFound("No proof of payment has been uploaded for this payment.");
        }
        try {
            Path path = Paths.get(payment.getProofStoragePath()).toAbsolutePath().normalize();
            if (!Files.exists(path) || !Files.isReadable(path)) {
                throw ApiException.notFound("The proof of payment file could not be found.");
            }
            Resource resource = new UrlResource(path.toUri());
            String contentType = payment.getProofContentType() == null
                    ? "application/octet-stream" : payment.getProofContentType();
            String fileName = payment.getProofFileName() == null ? "payment-proof" : payment.getProofFileName();
            return new PaymentProof(resource, contentType, fileName);
        } catch (IOException ex) {
            throw ApiException.notFound("The proof of payment file could not be read.");
        }
    }

    public record PaymentProof(Resource resource, String contentType, String fileName) {
    }

    private void deleteProofFile(String storagePath) {
        if (storagePath == null || storagePath.isBlank()) {
            return;
        }
        try {
            Files.deleteIfExists(Paths.get(storagePath));
        } catch (IOException ignored) {
            // Replacing a proof file should never block the new upload.
        }
    }

    // ------------------------------------------------------------- CASH RECORDING
    @Transactional
    public PaymentResponse recordCash(CashPaymentRequest request) {
        User staff = currentUserService.requireUser();
        Order order = orderRepository.findDetailedById(request.orderId())
                .orElseThrow(() -> ApiException.notFound("Order not found."));
        Payment payment = paymentRepository.findByOrder_Id(order.getId())
                .orElseThrow(() -> ApiException.notFound("Payment record not found for this order."));
        if (payment.getMethod() != PaymentMethod.CASH) {
            throw ApiException.badRequest("This order is set up for GCash, not cash.");
        }
        if (payment.getStatus() == PaymentStatus.PAID) {
            throw ApiException.conflict("This cash payment has already been recorded.");
        }
        if (request.amountReceived().compareTo(payment.getExpectedAmount()) < 0) {
            throw ApiException.badRequest("Amount received cannot be less than the order total of PHP "
                    + payment.getExpectedAmount().toPlainString() + ".");
        }

        payment.setStatus(PaymentStatus.PAID);
        payment.setSubmittedAmount(request.amountReceived());
        payment.setSubmittedAt(LocalDateTime.now());
        payment.setVerifiedAt(LocalDateTime.now());
        payment.setVerifiedBy(staff);
        payment.setRejectionReason(null);
        paymentRepository.save(payment);

        order.setPaymentStatus(PaymentStatus.PAID);
        orderRepository.save(order);

        PaymentVerification verification = new PaymentVerification();
        verification.setPayment(payment);
        verification.setStaff(staff);
        verification.setAction(VerificationAction.VERIFIED);
        verification.setExpectedAmount(payment.getExpectedAmount());
        verification.setSubmittedAmount(request.amountReceived());
        verification.setNotes(request.notes() == null || request.notes().isBlank()
                ? "Cash received at the counter." : request.notes().trim());
        verificationRepository.save(verification);

        notifyCustomer(payment.getCustomer().getId(), "Cash payment recorded",
                "We recorded your cash payment of PHP " + request.amountReceived() + " for order "
                        + order.getReference() + ". Thank you!",
                "PAYMENT");
        activityLogService.log(staff, "CASH_PAYMENT_RECORDED",
                "Recorded PHP " + request.amountReceived() + " cash for " + order.getReference());
        return mapper.payment(payment);
    }

    // --------------------------------------------------------------- VERIFICATION
    @Transactional
    public PaymentResponse verify(Long paymentId, VerifyPaymentRequest request) {
        User staff = currentUserService.requireUser();
        Payment payment = paymentRepository.findDetailedById(paymentId)
                .orElseThrow(() -> ApiException.notFound("Payment not found."));
        if (payment.getStatus() != PaymentStatus.PENDING_VERIFICATION) {
            throw ApiException.conflict("Only payments pending verification can be verified.");
        }
        payment.setStatus(PaymentStatus.PAID);
        payment.setVerifiedAt(LocalDateTime.now());
        payment.setVerifiedBy(staff);
        payment.setRejectionReason(null);
        paymentRepository.save(payment);

        Order order = payment.getOrder();
        order.setPaymentStatus(PaymentStatus.PAID);
        orderRepository.save(order);

        PaymentVerification verification = new PaymentVerification();
        verification.setPayment(payment);
        verification.setStaff(staff);
        verification.setAction(VerificationAction.VERIFIED);
        verification.setGcashReference(payment.getGcashReference());
        verification.setExpectedAmount(payment.getExpectedAmount());
        verification.setSubmittedAmount(payment.getSubmittedAmount());
        verification.setNotes(request == null || request.notes() == null || request.notes().isBlank()
                ? "Verified against shop GCash transaction records." : request.notes().trim());
        verificationRepository.save(verification);

        notifyCustomer(payment.getCustomer().getId(), "GCash payment verified",
                "Your GCash payment for order " + order.getReference() + " has been verified. Your order is now paid.",
                "PAYMENT");
        notifyStaff("GCash payment verified",
                "Payment for " + order.getReference() + " was verified by " + staff.getFullName() + ".",
                "/staff/payments");
        activityLogService.log(staff, "PAYMENT_VERIFIED",
                "Verified GCash payment " + payment.getGcashReference() + " for " + order.getReference());
        return mapper.payment(payment);
    }

    @Transactional
    public PaymentResponse reject(Long paymentId, RejectPaymentRequest request) {
        User staff = currentUserService.requireUser();
        Payment payment = paymentRepository.findDetailedById(paymentId)
                .orElseThrow(() -> ApiException.notFound("Payment not found."));
        if (payment.getStatus() != PaymentStatus.PENDING_VERIFICATION) {
            throw ApiException.conflict("Only payments pending verification can be rejected.");
        }
        payment.setStatus(PaymentStatus.REJECTED);
        payment.setRejectionReason(request.reason().trim());
        payment.setVerifiedAt(LocalDateTime.now());
        payment.setVerifiedBy(staff);
        paymentRepository.save(payment);

        Order order = payment.getOrder();
        order.setPaymentStatus(PaymentStatus.REJECTED);
        orderRepository.save(order);

        PaymentVerification verification = new PaymentVerification();
        verification.setPayment(payment);
        verification.setStaff(staff);
        verification.setAction(VerificationAction.REJECTED);
        verification.setGcashReference(payment.getGcashReference());
        verification.setExpectedAmount(payment.getExpectedAmount());
        verification.setSubmittedAmount(payment.getSubmittedAmount());
        verification.setNotes(request.reason().trim());
        verificationRepository.save(verification);

        notifyCustomer(payment.getCustomer().getId(), "GCash payment rejected",
                "Your GCash payment for order " + order.getReference() + " could not be verified. Reason: "
                        + request.reason().trim() + " Please review and resubmit your payment details.",
                "PAYMENT");
        activityLogService.log(staff, "PAYMENT_REJECTED",
                "Rejected GCash payment " + payment.getGcashReference() + " for " + order.getReference());
        return mapper.payment(payment);
    }

    @Transactional
    public PaymentResponse refund(Long paymentId, VerifyPaymentRequest request) {
        User staff = currentUserService.requireUser();
        Payment payment = paymentRepository.findDetailedById(paymentId)
                .orElseThrow(() -> ApiException.notFound("Payment not found."));
        if (payment.getStatus() != PaymentStatus.PAID) {
            throw ApiException.conflict("Only a paid transaction can be marked as refunded.");
        }
        payment.setStatus(PaymentStatus.REFUNDED);
        paymentRepository.save(payment);
        Order order = payment.getOrder();
        order.setPaymentStatus(PaymentStatus.REFUNDED);
        orderRepository.save(order);

        PaymentVerification verification = new PaymentVerification();
        verification.setPayment(payment);
        verification.setStaff(staff);
        verification.setAction(VerificationAction.REFUNDED);
        verification.setGcashReference(payment.getGcashReference());
        verification.setExpectedAmount(payment.getExpectedAmount());
        verification.setSubmittedAmount(payment.getSubmittedAmount());
        verification.setNotes(request == null || request.notes() == null || request.notes().isBlank()
                ? "Payment marked as refunded." : request.notes().trim());
        verificationRepository.save(verification);

        notifyCustomer(payment.getCustomer().getId(), "Payment refunded",
                "Order " + order.getReference() + " has been marked as refunded. Please contact the shop for details.",
                "PAYMENT");
        activityLogService.log(staff, "PAYMENT_REFUNDED",
                "Marked payment for " + order.getReference() + " as refunded");
        return mapper.payment(payment);
    }

    // ------------------------------------------------------------------- LISTS
    @Transactional(readOnly = true)
    public List<PaymentResponse> pending() {
        return paymentRepository.findByStatusOrderByCreatedAtDesc(PaymentStatus.PENDING_VERIFICATION)
                .stream().map(mapper::payment).toList();
    }

    @Transactional(readOnly = true)
    public List<PaymentResponse> byMethod(PaymentMethod method) {
        return paymentRepository.findByMethodOrderByCreatedAtDesc(method).stream().map(mapper::payment).toList();
    }

    @Transactional(readOnly = true)
    public List<PaymentResponse> all() {
        return paymentRepository.findAllByOrderByCreatedAtDesc().stream().map(mapper::payment).toList();
    }

    @Transactional(readOnly = true)
    public List<PaymentResponse> myPayments() {
        User user = currentUserService.requireUser();
        return paymentRepository.findByCustomer_IdOrderByCreatedAtDesc(user.getId()).stream()
                .map(mapper::payment).toList();
    }

    @Transactional(readOnly = true)
    public List<PaymentVerificationResponse> verificationRecords() {
        return verificationRepository.findAllByOrderByCreatedAtDesc().stream().map(mapper::verification).toList();
    }

    @Transactional(readOnly = true)
    public List<PaymentVerificationResponse> verificationRecordsForPayment(Long paymentId) {
        return verificationRepository.findByPayment_IdOrderByCreatedAtDesc(paymentId).stream()
                .map(mapper::verification).toList();
    }

    // ----------------------------------------------------------------- HELPERS
    private void notifyCustomer(Long customerId, String title, String message, String type) {
        eventPublisher.publish(new NotificationEvent(List.of(customerId), title, message, type, "/my-orders"));
    }

    private void notifyStaff(String title, String message, String link) {
        List<Long> recipients = userRepository.findAllByRole_NameInOrderByCreatedAtDesc(Roles.PAYMENT_ROLES)
                .stream().filter(User::isActive).map(User::getId).toList();
        if (!recipients.isEmpty()) {
            eventPublisher.publish(new NotificationEvent(recipients, title, message, "PAYMENT", link));
        }
    }

    static BigDecimal normalize(BigDecimal value) {
        return value == null ? BigDecimal.ZERO : value.setScale(2, java.math.RoundingMode.HALF_UP);
    }
}
