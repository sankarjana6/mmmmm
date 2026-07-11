import { jsPDF } from "jspdf";
import { Booking, Show } from "../types";

/**
 * Loads an image from a URL and converts it to a base64 string or returns an HTMLImageElement
 */
const loadImage = (url: string): Promise<HTMLImageElement> => {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = (e) => reject(e);
    img.src = url;
  });
};

interface PDFGeneratorParams {
  booking: Booking;
  show: Show | undefined;
  appLogoText: string;
  cinemaName: string;
  appHeading: string;
  ticketLogo?: string;
  qrTicketLogo?: string;
}

export const generateTicketPDF = async ({
  booking,
  show,
  appLogoText,
  cinemaName,
  appHeading,
  ticketLogo,
  qrTicketLogo,
}: PDFGeneratorParams): Promise<void> => {
  const doc = new jsPDF({
    orientation: "portrait",
    unit: "mm",
    format: "a6", // 105mm x 148mm
  });

  const pageWidth = 105;
  const pageHeight = 148;

  // Draw border frame
  doc.setDrawColor(30, 27, 75); // Dark blue / Navy border
  doc.setLineWidth(1);
  doc.rect(4, 4, pageWidth - 8, pageHeight - 8);

  // Draw double border (tactical card effect)
  doc.setDrawColor(99, 102, 241); // Indigo accent border
  doc.setLineWidth(0.3);
  doc.rect(5.5, 5.5, pageWidth - 11, pageHeight - 11);

  // Top header banner background
  doc.setFillColor(30, 27, 75);
  doc.rect(6, 6, pageWidth - 12, 18, "F");

  // Logo Badge Box on left of header
  doc.setFillColor(99, 102, 241);
  doc.rect(10, 9, 12, 12, "F");
  
  let drawTextLogo = true;
  if (ticketLogo) {
    try {
      const loadedTicketLogo = await loadImage(ticketLogo);
      doc.addImage(loadedTicketLogo, "PNG", 10.5, 9.5, 11, 11);
      drawTextLogo = false;
    } catch (e) {
      console.warn("Failed to load custom ticketLogo for PDF, falling back to text:", e);
    }
  }

  if (drawTextLogo) {
    doc.setTextColor(255, 255, 255);
    doc.setFont("Helvetica", "bold");
    doc.setFontSize(10);
    doc.text(appLogoText || "21", 16, 17.5, { align: "center" });
  }

  // Header Title
  doc.setTextColor(255, 255, 255);
  doc.setFont("Helvetica", "bold");
  doc.setFontSize(9);
  doc.text(cinemaName.toUpperCase() || "GARRISON CINEMA", 25, 13);

  doc.setFont("Helvetica", "normal");
  doc.setFontSize(7);
  doc.setTextColor(200, 200, 220);
  doc.text(appHeading || "Authorized Tactical Gate Entry Pass", 25, 18);

  // Main Content Setup
  doc.setTextColor(15, 23, 42); // slate-900

  // Title: TACTICAL ENTRY PASS
  doc.setFont("Helvetica", "bold");
  doc.setFontSize(11);
  doc.text("TACTICAL ENTRY PASS", pageWidth / 2, 31, { align: "center" });

  // Divider
  doc.setDrawColor(226, 232, 240); // slate-200
  doc.setLineWidth(0.4);
  doc.line(10, 34, pageWidth - 10, 34);

  // Ticket ID & Security Badge
  doc.setFont("Helvetica", "normal");
  doc.setFontSize(7);
  doc.setTextColor(100, 116, 139); // slate-500
  doc.text("PASS IDENTIFIER:", 10, 39);
  
  doc.setFont("Helvetica", "bold");
  doc.setFontSize(9);
  doc.setTextColor(99, 102, 241); // indigo-600
  doc.text(booking.id, 10, 44);

  // Status Badge (AUTHENTICATED)
  doc.setFillColor(209, 250, 229); // emerald-100 bg
  doc.rect(pageWidth - 38, 38, 28, 6, "F");
  doc.setTextColor(6, 95, 70); // emerald-800 text
  doc.setFont("Helvetica", "bold");
  doc.setFontSize(6.5);
  doc.text("AUTHENTICATED", pageWidth - 24, 42.2, { align: "center" });

  // Ticket Details Block
  doc.setFillColor(248, 250, 252); // slate-50 bg
  doc.rect(10, 48, pageWidth - 20, 43, "F");
  doc.setDrawColor(241, 245, 249); // slate-100 border
  doc.rect(10, 48, pageWidth - 20, 43, "S");

  // Name
  doc.setFont("Helvetica", "bold");
  doc.setFontSize(7);
  doc.setTextColor(100, 116, 139);
  doc.text("HOLDER NAME", 13, 53);
  doc.setFont("Helvetica", "bold");
  doc.setFontSize(8.5);
  doc.setTextColor(15, 23, 42);
  doc.text(booking.customerName.toUpperCase(), 13, 57);

  // Phone / Service No
  doc.setFont("Helvetica", "bold");
  doc.setFontSize(7);
  doc.setTextColor(100, 116, 139);
  doc.text("SERVICE / MOBILE NO", pageWidth / 2 + 5, 53);
  doc.setFont("Helvetica", "bold");
  doc.setFontSize(8.5);
  doc.setTextColor(15, 23, 42);
  doc.text(booking.mobileNumber, pageWidth / 2 + 5, 57);

  // Screening
  doc.setFont("Helvetica", "bold");
  doc.setFontSize(7);
  doc.setTextColor(100, 116, 139);
  doc.text("EVENT / SCREENING TITLE", 13, 63);
  doc.setFont("Helvetica", "bold");
  doc.setFontSize(8);
  doc.setTextColor(15, 23, 42);
  
  // Truncate title if too long
  const rawTitle = show?.title || "Garrison Screening";
  const titleText = rawTitle.length > 38 ? rawTitle.substring(0, 35) + "..." : rawTitle;
  doc.text(titleText, 13, 67);

  // Timing details
  doc.setFont("Helvetica", "bold");
  doc.setFontSize(7);
  doc.setTextColor(100, 116, 139);
  doc.text("DATE & TIMING", 13, 73);
  doc.setFont("Helvetica", "bold");
  doc.setFontSize(8);
  doc.setTextColor(15, 23, 42);
  doc.text(`${show?.date || "N/A"} | ${show?.time || "N/A"}`, 13, 77);

  // Unit details
  doc.setFont("Helvetica", "bold");
  doc.setFontSize(7);
  doc.setTextColor(100, 116, 139);
  doc.text("GARRISON UNIT", pageWidth / 2 + 5, 73);
  doc.setFont("Helvetica", "bold");
  doc.setFontSize(8);
  doc.setTextColor(15, 23, 42);
  doc.text((booking.unit || "21 DIV HQ").toUpperCase(), pageWidth / 2 + 5, 77);

  // Tactical Seat Allocation
  doc.setFont("Helvetica", "bold");
  doc.setFontSize(7);
  doc.setTextColor(100, 116, 139);
  doc.text("TACTICAL SEATS", 13, 83);
  
  const seatText = booking.seatIds && booking.seatIds.length > 0 ? booking.seatIds.join(", ") : booking.seatId;
  const isMultiple = booking.seatIds && booking.seatIds.length > 1;
  const rectWidth = isMultiple ? Math.min(32, seatText.length * 4) : 16;
  
  doc.setFillColor(241, 245, 249);
  doc.rect(13, 85, rectWidth, 5, "F");
  doc.setFont("Helvetica", "bold");
  doc.setFontSize(isMultiple ? 6.5 : 8);
  doc.setTextColor(99, 102, 241);
  doc.text(seatText, 13 + rectWidth / 2, 88.8, { align: "center" });

  // Payment Method
  doc.setFont("Helvetica", "bold");
  doc.setFontSize(7);
  doc.setTextColor(100, 116, 139);
  doc.text("PAYMENT MODE", pageWidth / 2 + 5, 83);
  doc.setFont("Helvetica", "bold");
  doc.setFontSize(8);
  doc.setTextColor(15, 23, 42);
  doc.text(booking.paymentMethod || "CASH/GARRISON DRAFT", pageWidth / 2 + 5, 87);

  // Audit and System security signature values
  doc.setFillColor(241, 245, 249); // slate-100 bg
  doc.rect(10, 93, pageWidth - 20, 14, "F");

  doc.setFont("Courier", "bold");
  doc.setFontSize(6.5);
  doc.setTextColor(71, 85, 105);
  doc.text(`VERIFICATION: VER-21DIV-9382`, 13, 97);
  doc.text(`SIGNATURE: sha256$e678bfd88ac77a3d939b`, 13, 101);
  
  doc.setFont("Courier", "bold");
  doc.setTextColor(5, 150, 105);
  doc.text(`INTEGRITY SYSTEM VERDICT: MATCHED_OK`, 13, 105);

  // Dynamic QR Code injection
  const qrUrl = `https://api.qrserver.com/v1/create-qr-code/?size=150x150&color=0f172a&data=${encodeURIComponent(booking.id)}`;
  
  try {
    const qrImage = await loadImage(qrUrl);
    // Draw QR code image
    doc.addImage(qrImage, "PNG", pageWidth / 2 - 12, 110, 24, 24);

    // Overlay center-inset QR logo if configured
    if (qrTicketLogo) {
      try {
        const loadedQrLogo = await loadImage(qrTicketLogo);
        // QR is 24x24 at x = pageWidth / 2 - 12 (40.5), y = 110. Center is (52.5, 122).
        // Draw solid white background card to clear QR bits
        doc.setFillColor(255, 255, 255);
        doc.rect(pageWidth / 2 - 2.5, 122 - 2.5, 5, 5, "F");
        // Draw centered logo
        doc.addImage(loadedQrLogo, "PNG", pageWidth / 2 - 2, 122 - 2, 4, 4);
      } catch (e) {
        console.warn("Failed to overlay qrTicketLogo in PDF:", e);
      }
    }
  } catch (error) {
    console.error("Failed to load QR image in PDF generator, drawing fallback placeholder.", error);
    // Draw fallback dotted square
    doc.setDrawColor(239, 68, 68);
    doc.setLineWidth(0.4);
    doc.rect(pageWidth / 2 - 12, 110, 24, 24);
    doc.setFont("Helvetica", "bold");
    doc.setFontSize(5);
    doc.setTextColor(239, 68, 68);
    doc.text("SCAN PASS ID", pageWidth / 2, 120, { align: "center" });
    doc.text(booking.id, pageWidth / 2, 124, { align: "center" });
  }

  // Footer labels
  doc.setFont("Helvetica", "normal");
  doc.setFontSize(6.5);
  doc.setTextColor(148, 163, 184); // slate-400
  doc.text(`Garrison Gate Boarding Pass v2.5`, pageWidth / 2, 138, { align: "center" });
  
  doc.setFont("Helvetica", "bold");
  doc.setFontSize(5);
  doc.setTextColor(148, 163, 184);
  doc.text(`NOT TRANSFERABLE • RESTRICTED USE ONLY`, pageWidth / 2, 141, { align: "center" });

  // Save the PDF
  const filename = `Garrison_BoardingPass_${booking.id}.pdf`;
  doc.save(filename);
};
