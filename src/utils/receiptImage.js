import { formatCurrency, formatDateTime } from '../utils';

/**
 * Renders a crisp, high-resolution RR FASHIONS receipt PNG directly via HTML5 Canvas.
 * Zero external dependencies, works offline, and never breaks on Tailwind CSS colors.
 */
export async function generateReceiptPngBlob(sale, storeInfo) {
  const cur = storeInfo?.currency || '₹';
  const width = 760;
  const pad = 48;
  const lineH = 34;

  const itemsCount = sale.items?.length || 0;
  const extraRows =
    (sale.discount > 0 ? 1 : 0) +
    (sale.taxAmount > 0 ? 1 : 0) +
    (sale.balanceDue > 0 ? 2 : 0) +
    (sale.notes ? 1 : 0);

  const height = 430 + itemsCount * 58 + extraRows * 36;

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');

  // Background
  ctx.fillStyle = '#FAF7F5';
  ctx.fillRect(0, 0, width, height);

  // White card with subtle border
  const cardX = 24;
  const cardY = 24;
  const cardW = width - 48;
  const cardH = height - 48;
  ctx.fillStyle = '#FFFFFF';
  ctx.strokeStyle = '#E8DBD6';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(cardX, cardY, cardW, cardH, 24);
  ctx.fill();
  ctx.stroke();

  // Top Plum Banner
  const grad = ctx.createLinearGradient(cardX, cardY, cardX + cardW, cardY + 120);
  grad.addColorStop(0, '#8F3659');
  grad.addColorStop(1, '#5D1E38');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.roundRect(cardX, cardY, cardW, 132, [24, 24, 0, 0]);
  ctx.fill();

  // Store Name
  ctx.fillStyle = '#FFFFFF';
  ctx.textAlign = 'center';
  ctx.font = 'bold 34px Georgia, serif';
  ctx.fillText(storeInfo?.name || 'RR FASHIONS', width / 2, cardY + 56);

  ctx.fillStyle = '#F6DDE6';
  ctx.font = '15px Inter, Arial, sans-serif';
  if (storeInfo?.tagline) {
    ctx.fillText(storeInfo.tagline, width / 2, cardY + 84);
  }
  const contact = [storeInfo?.address, storeInfo?.phone].filter(Boolean).join(' • ');
  if (contact) {
    ctx.fillText(contact, width / 2, cardY + 110);
  }

  // Bill & Customer Meta
  let y = cardY + 170;
  ctx.textAlign = 'left';
  ctx.fillStyle = '#2A1F24';
  ctx.font = 'bold 18px Inter, Arial, sans-serif';
  ctx.fillText(`Bill No: ${sale.invoiceNo}`, pad, y);

  ctx.textAlign = 'right';
  ctx.fillText(sale.customerName || 'Walk-in Customer', width - pad, y);

  y += 26;
  ctx.textAlign = 'left';
  ctx.fillStyle = '#6B5B60';
  ctx.font = '15px Inter, Arial, sans-serif';
  ctx.fillText(formatDateTime(sale.date), pad, y);

  ctx.textAlign = 'right';
  ctx.fillStyle = '#7A2E4D';
  ctx.font = 'bold 15px Inter, Arial, sans-serif';
  ctx.fillText(`Paid via ${sale.paymentMode}`, width - pad, y);

  // Table Header
  y += 32;
  ctx.fillStyle = '#FAF2F5';
  ctx.fillRect(pad - 8, y - 22, width - (pad - 8) * 2, 36);
  ctx.fillStyle = '#7A6B70';
  ctx.font = 'bold 14px Inter, Arial, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('ITEM', pad, y);
  ctx.textAlign = 'center';
  ctx.fillText('QTY', width - 250, y);
  ctx.textAlign = 'right';
  ctx.fillText('RATE', width - 150, y);
  ctx.fillText('AMOUNT', width - pad, y);

  y += 36;

  // Items
  for (const item of sale.items || []) {
    ctx.textAlign = 'left';
    ctx.fillStyle = '#2A1F24';
    ctx.font = 'bold 16px Inter, Arial, sans-serif';
    const itemName = item.name.length > 34 ? item.name.slice(0, 33) + '…' : item.name;
    ctx.fillText(itemName, pad, y);

    ctx.textAlign = 'center';
    ctx.font = '16px Inter, Arial, sans-serif';
    ctx.fillText(String(item.qty), width - 250, y);

    ctx.textAlign = 'right';
    ctx.fillStyle = '#5E4E54';
    ctx.fillText(formatCurrency(item.price, cur), width - 150, y);

    ctx.fillStyle = '#2A1F24';
    ctx.font = 'bold 16px Inter, Arial, sans-serif';
    ctx.fillText(formatCurrency(item.total, cur), width - pad, y);

    y += 20;
    ctx.textAlign = 'left';
    ctx.fillStyle = '#8A7A80';
    ctx.font = '13px Inter, Arial, sans-serif';
    ctx.fillText(item.category || '', pad, y);

    // Subtle divider
    y += 14;
    ctx.strokeStyle = '#F2E9E5';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(pad, y);
    ctx.lineTo(width - pad, y);
    ctx.stroke();

    y += 24;
  }

  // Totals
  y += 6;
  const drawSummaryRow = (label, value, color = '#5E4E54', bold = false, size = 16) => {
    ctx.textAlign = 'left';
    ctx.fillStyle = color;
    ctx.font = `${bold ? 'bold ' : ''}${size}px Inter, Arial, sans-serif`;
    ctx.fillText(label, pad, y);
    ctx.textAlign = 'right';
    ctx.fillText(value, width - pad, y);
    y += lineH;
  };

  drawSummaryRow('Subtotal', formatCurrency(sale.subtotal, cur));
  if (sale.discount > 0) {
    drawSummaryRow('Discount / Savings', `- ${formatCurrency(sale.discount, cur)}`, '#047857');
  }
  if (sale.taxAmount > 0) {
    drawSummaryRow(`GST / Tax (${sale.taxPercent}%)`, `+ ${formatCurrency(sale.taxAmount, cur)}`);
  }

  // Grand Total Divider
  ctx.strokeStyle = '#DFD2CE';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(pad, y - 16);
  ctx.lineTo(width - pad, y - 16);
  ctx.stroke();
  y += 6;

  drawSummaryRow(
    sale.balanceDue > 0 ? 'Bill Total' : 'Total Paid',
    formatCurrency(sale.grandTotal, cur),
    '#7A2E4D',
    true,
    22
  );

  if (sale.balanceDue > 0) {
    drawSummaryRow('Amount Paid', formatCurrency(sale.amountPaid || 0, cur), '#047857', true, 15);
    drawSummaryRow('Balance Due (Udhaar)', formatCurrency(sale.balanceDue, cur), '#B45309', true, 16);
  }

  // Footer
  y += 18;
  ctx.textAlign = 'center';
  ctx.fillStyle = '#5E4E54';
  ctx.font = 'bold 16px Inter, Arial, sans-serif';
  ctx.fillText('Thank you for shopping with us!', width / 2, y);
  y += 22;
  ctx.fillStyle = '#8A7A80';
  ctx.font = '13px Inter, Arial, sans-serif';
  ctx.fillText('Visit again for the latest ladies fashion, cosmetics & more.', width / 2, y);

  return new Promise((resolve) => {
    canvas.toBlob((blob) => resolve(blob), 'image/png', 1.0);
  });
}
