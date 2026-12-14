package com.dapitcoffee.service;

import com.lowagie.text.Document;
import com.lowagie.text.Element;
import com.lowagie.text.Font;
import com.lowagie.text.FontFactory;
import com.lowagie.text.PageSize;
import com.lowagie.text.Paragraph;
import com.lowagie.text.Phrase;
import com.lowagie.text.pdf.PdfPCell;
import com.lowagie.text.pdf.PdfPTable;
import com.lowagie.text.pdf.PdfWriter;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.awt.Color;
import java.io.ByteArrayOutputStream;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.nio.charset.StandardCharsets;
import java.time.LocalDate;
import java.util.List;
import java.util.Map;

/**
 * Builds downloadable sales report files (CSV + PDF) from the same data the
 * dashboard uses, so exports always match what the owner sees on screen.
 */
@Service
public class ReportExportService {

    private final ReportService reportService;

    public ReportExportService(ReportService reportService) {
        this.reportService = reportService;
    }

    @Transactional(readOnly = true)
    public byte[] csv(LocalDate from, LocalDate to) {
        Map<String, Object> report = reportService.salesReport(from, to);
        StringBuilder out = new StringBuilder();
        out.append("Dapit Coffee Sales Report\n");
        out.append("Period,").append(report.get("from")).append(" to ").append(report.get("to")).append("\n\n");

        out.append("Summary\n");
        out.append("Metric,Value\n");
        out.append("Total revenue,").append(money(report.get("totalRevenue"))).append('\n');
        out.append("Total orders,").append(report.get("totalOrders")).append('\n');
        out.append("Paid orders,").append(report.get("paidOrders")).append('\n');
        out.append("Completed orders,").append(report.get("completedOrders")).append('\n');
        out.append("Cancelled orders,").append(report.get("cancelledOrders")).append('\n');
        out.append("Average order value,").append(money(report.get("averageOrderValue"))).append("\n\n");

        out.append("Revenue by day\n");
        out.append("Date,Orders,Revenue\n");
        for (Map<String, Object> day : maps(report.get("revenueByDay"))) {
            out.append(day.get("date")).append(',')
                    .append(day.get("orders")).append(',')
                    .append(money(day.get("revenue"))).append('\n');
        }
        out.append('\n');

        out.append("Top products\n");
        out.append("Product,Units sold,Revenue\n");
        for (Map<String, Object> product : maps(report.get("topProducts"))) {
            out.append(csvCell(product.get("name"))).append(',')
                    .append(product.get("quantity")).append(',')
                    .append(money(product.get("revenue"))).append('\n');
        }
        out.append('\n');

        out.append("Payment methods\n");
        out.append("Method,Payments,Amount\n");
        for (Map<String, Object> payment : maps(report.get("paymentBreakdown"))) {
            out.append(csvCell(payment.get("method"))).append(',')
                    .append(payment.get("count")).append(',')
                    .append(money(payment.get("amount"))).append('\n');
        }
        return out.toString().getBytes(StandardCharsets.UTF_8);
    }

    @Transactional(readOnly = true)
    public byte[] pdf(LocalDate from, LocalDate to) {
        Map<String, Object> report = reportService.salesReport(from, to);
        ByteArrayOutputStream buffer = new ByteArrayOutputStream();
        Document document = new Document(PageSize.A4, 42, 42, 48, 42);
        try {
            PdfWriter.getInstance(document, buffer);
            document.open();

            Font title = FontFactory.getFont(FontFactory.HELVETICA_BOLD, 20, new Color(74, 44, 28));
            Font subtitle = FontFactory.getFont(FontFactory.HELVETICA, 11, new Color(120, 96, 80));
            Font heading = FontFactory.getFont(FontFactory.HELVETICA_BOLD, 13, new Color(74, 44, 28));
            Font body = FontFactory.getFont(FontFactory.HELVETICA, 10, Color.DARK_GRAY);
            Font bodyBold = FontFactory.getFont(FontFactory.HELVETICA_BOLD, 10, Color.DARK_GRAY);

            Paragraph heading1 = new Paragraph("Dapit Coffee — Sales Report", title);
            heading1.setAlignment(Element.ALIGN_LEFT);
            document.add(heading1);
            document.add(new Paragraph("Period: " + report.get("from") + " to " + report.get("to"), subtitle));
            document.add(new Paragraph("Generated: " + java.time.LocalDateTime.now()
                    .format(java.time.format.DateTimeFormatter.ofPattern("MMM d, yyyy h:mm a")), subtitle));
            document.add(new Paragraph(" "));

            document.add(new Paragraph("Summary", heading));
            PdfPTable summary = new PdfPTable(new float[]{3, 2});
            summary.setWidthPercentage(100);
            summary.setSpacingBefore(6);
            summary.setSpacingAfter(14);
            addRow(summary, "Total revenue", "PHP " + money(report.get("totalRevenue")), body, bodyBold);
            addRow(summary, "Total orders", String.valueOf(report.get("totalOrders")), body, bodyBold);
            addRow(summary, "Paid orders", String.valueOf(report.get("paidOrders")), body, bodyBold);
            addRow(summary, "Completed orders", String.valueOf(report.get("completedOrders")), body, bodyBold);
            addRow(summary, "Cancelled orders", String.valueOf(report.get("cancelledOrders")), body, bodyBold);
            addRow(summary, "Average order value", "PHP " + money(report.get("averageOrderValue")), body, bodyBold);
            document.add(summary);

            document.add(new Paragraph("Revenue by day", heading));
            PdfPTable daily = new PdfPTable(new float[]{2, 1, 2});
            daily.setWidthPercentage(100);
            daily.setSpacingBefore(6);
            daily.setSpacingAfter(14);
            headerRow(daily, bodyBold, "Date", "Orders", "Revenue");
            for (Map<String, Object> day : maps(report.get("revenueByDay"))) {
                daily.addCell(cell(String.valueOf(day.get("date")), body));
                daily.addCell(cell(String.valueOf(day.get("orders")), body));
                daily.addCell(cell("PHP " + money(day.get("revenue")), body));
            }
            document.add(daily);

            document.add(new Paragraph("Top products", heading));
            PdfPTable products = new PdfPTable(new float[]{4, 1.4f, 2});
            products.setWidthPercentage(100);
            products.setSpacingBefore(6);
            products.setSpacingAfter(14);
            headerRow(products, bodyBold, "Product", "Units", "Revenue");
            for (Map<String, Object> product : maps(report.get("topProducts"))) {
                products.addCell(cell(String.valueOf(product.get("name")), body));
                products.addCell(cell(String.valueOf(product.get("quantity")), body));
                products.addCell(cell("PHP " + money(product.get("revenue")), body));
            }
            document.add(products);

            document.add(new Paragraph("Payment methods", heading));
            PdfPTable payments = new PdfPTable(new float[]{2, 1.4f, 2});
            payments.setWidthPercentage(100);
            payments.setSpacingBefore(6);
            headerRow(payments, bodyBold, "Method", "Payments", "Amount");
            for (Map<String, Object> payment : maps(report.get("paymentBreakdown"))) {
                payments.addCell(cell(String.valueOf(payment.get("method")), body));
                payments.addCell(cell(String.valueOf(payment.get("count")), body));
                payments.addCell(cell("PHP " + money(payment.get("amount")), body));
            }
            document.add(payments);

            document.close();
        } catch (Exception ex) {
            throw new IllegalStateException("Unable to build the PDF report.", ex);
        }
        return buffer.toByteArray();
    }

    private void addRow(PdfPTable table, String label, String value, Font labelFont, Font valueFont) {
        PdfPCell left = cell(label, labelFont);
        left.setBackgroundColor(new Color(248, 243, 237));
        table.addCell(left);
        table.addCell(cell(value, valueFont));
    }

    private void headerRow(PdfPTable table, Font font, String... labels) {
        for (String label : labels) {
            PdfPCell cell = cell(label, font);
            cell.setBackgroundColor(new Color(74, 44, 28));
            cell.setPhrase(new Phrase(label, FontFactory.getFont(FontFactory.HELVETICA_BOLD, 10, Color.WHITE)));
            table.addCell(cell);
        }
    }

    private PdfPCell cell(String text, Font font) {
        PdfPCell cell = new PdfPCell(new Phrase(text == null ? "" : text, font));
        cell.setPadding(6);
        return cell;
    }

    @SuppressWarnings("unchecked")
    private List<Map<String, Object>> maps(Object value) {
        return value instanceof List<?> list ? (List<Map<String, Object>>) list : List.of();
    }

    private String money(Object value) {
        BigDecimal amount = value instanceof BigDecimal b ? b : BigDecimal.ZERO;
        return amount.setScale(2, RoundingMode.HALF_UP).toPlainString();
    }

    private String csvCell(Object value) {
        String text = value == null ? "" : String.valueOf(value);
        if (text.contains(",") || text.contains("\"") || text.contains("\n")) {
            return '"' + text.replace("\"", "\"\"") + '"';
        }
        return text;
    }
}
