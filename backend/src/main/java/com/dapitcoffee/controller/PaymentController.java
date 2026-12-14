package com.dapitcoffee.controller;

import com.dapitcoffee.dto.ApiDtos.*;
import com.dapitcoffee.service.PaymentService;
import jakarta.validation.Valid;
import org.springframework.core.io.Resource;
import org.springframework.http.ContentDisposition;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.nio.charset.StandardCharsets;
import java.util.List;

@RestController
@RequestMapping("/api/payments")
public class PaymentController {

    private final PaymentService paymentService;

    public PaymentController(PaymentService paymentService) {
        this.paymentService = paymentService;
    }

    @PostMapping("/gcash/submit")
    public PaymentResponse submitGcash(@Valid @RequestBody GcashSubmitRequest request) {
        return paymentService.submitGcash(request);
    }

    @PostMapping("/cash")
    public PaymentResponse recordCash(@Valid @RequestBody CashPaymentRequest request) {
        return paymentService.recordCash(request);
    }

    @GetMapping("/my-payments")
    public List<PaymentResponse> myPayments() {
        return paymentService.myPayments();
    }

    @PostMapping(value = "/{id}/proof", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public PaymentResponse uploadProof(@PathVariable Long id, @RequestPart("file") MultipartFile file) {
        return paymentService.uploadProof(id, file);
    }

    @GetMapping("/{id}/proof")
    public ResponseEntity<Resource> proof(@PathVariable Long id) {
        PaymentService.PaymentProof proof = paymentService.loadProof(id);
        ContentDisposition disposition = ContentDisposition.inline()
                .filename(proof.fileName(), StandardCharsets.UTF_8)
                .build();
        return ResponseEntity.ok()
                .header(HttpHeaders.CONTENT_DISPOSITION, disposition.toString())
                .contentType(MediaType.parseMediaType(proof.contentType()))
                .body(proof.resource());
    }
}
