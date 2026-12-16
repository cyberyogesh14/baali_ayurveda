import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Check, Copy, Loader2, Printer, ReceiptText, X } from 'lucide-react';
import { apiFetch } from '../../lib/api';

const formatCurrency = (val) =>
  `Rs.${Number(val || 0).toLocaleString('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;

const formatCurrencyHTML = (val) =>
  `&#8377;${Number(val || 0).toLocaleString('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;

const escapeHtml = (str) =>
  String(str == null ? '' : str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

export function buildThermalPrintHtml(invoice, paperWidthMm = 80) {
  const widthMm = paperWidthMm === 58 ? 58 : 80;
  const contentWidthMm = widthMm === 58 ? 48 : 72;
  const fontSize = widthMm === 58 ? '10px' : '11.5px';

  const dateStr = new Date(invoice.orderDate || invoice.invoicePreparedAt || Date.now()).toLocaleString(
    'en-IN',
    {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }
  );

  const addr = invoice.customer?.shippingAddress || {};
  const addrLines = [
    addr.addressLine1,
    addr.addressLine2,
    [addr.city, addr.state, addr.pincode].filter(Boolean).join(', '),
  ]
    .filter(Boolean)
    .map(escapeHtml)
    .join('<br />');

  const paymentLabel =
    invoice.paymentMethod === 'online'
      ? `ONLINE (${String(invoice.paymentChannel || 'RAZORPAY').toUpperCase()})`
      : 'CASH ON DELIVERY (COD)';

  const itemsHtml = (invoice.items || [])
    .map(
      (item) => `
      <tr>
        <td colspan="4" class="item-name">${escapeHtml(item.name)}${
        item.sku ? ` <span class="muted">[${escapeHtml(item.sku)}]</span>` : ''
      }</td>
      </tr>
      <tr class="item-nums">
        <td></td>
        <td class="c">${item.quantity}</td>
        <td class="r">${formatCurrencyHTML(item.unitPrice)}</td>
        <td class="r bold">${formatCurrencyHTML(item.lineTotal)}</td>
      </tr>
    `
    )
    .join('');

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <title>Thermal Invoice - ${escapeHtml(invoice.invoiceNumber)}</title>
  <style>
    @page {
      size: ${widthMm}mm auto;
      margin: 2mm;
    }
    * {
      box-sizing: border-box;
    }
    html, body {
      margin: 0;
      padding: 0;
      width: ${contentWidthMm}mm;
      background: #fff;
      color: #000;
      font-family: 'Courier New', Courier, monospace;
      font-size: ${fontSize};
      line-height: 1.35;
      -webkit-print-color-adjust: exact;
    }
    .receipt {
      width: 100%;
      padding: 2mm 0;
    }
    .c { text-align: center; }
    .r { text-align: right; }
    .bold { font-weight: 700; }
    .muted { font-size: 0.88em; }
    .store-name {
      font-size: 1.35em;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.5px;
      margin: 0 0 2px;
    }
    .dash {
      border-top: 1px dashed #000;
      margin: 6px 0;
    }
    .double-dash {
      border-top: 2px dashed #000;
      margin: 6px 0;
    }
    .kv {
      display: flex;
      justify-content: space-between;
      gap: 6px;
      margin: 2px 0;
    }
    table {
      width: 100%;
      border-collapse: collapse;
    }
    th {
      text-align: left;
      border-bottom: 1px dashed #000;
      padding: 3px 0;
      font-size: 0.92em;
    }
    th.c, td.c { text-align: center; }
    th.r, td.r { text-align: right; }
    .item-name {
      padding-top: 4px;
      font-weight: 600;
      word-break: break-word;
    }
    .item-nums td {
      padding-bottom: 3px;
      border-bottom: 1px dotted #ccc;
    }
    .grand-total {
      font-size: 1.25em;
      font-weight: 700;
      padding: 4px 0;
    }
    .footer {
      margin-top: 8px;
      text-align: center;
      font-size: 0.9em;
    }
    .barcode-box {
      margin: 6px auto 2px;
      padding: 3px 6px;
      border: 1px solid #000;
      display: inline-block;
      font-weight: 700;
      letter-spacing: 1px;
    }
  </style>
</head>
<body>
  <div class="receipt">
    <div class="c">
      <div class="store-name">${escapeHtml(invoice.store?.name || 'Baali Ayurveda')}</div>
      ${invoice.store?.address ? `<div>${escapeHtml(invoice.store.address)}</div>` : ''}
      ${invoice.store?.phone ? `<div>Ph: ${escapeHtml(invoice.store.phone)}</div>` : ''}
      ${invoice.store?.gstin ? `<div>GSTIN: ${escapeHtml(invoice.store.gstin)}</div>` : ''}
    </div>

    <div class="double-dash"></div>
    <div class="c bold">TAX / RETAIL INVOICE</div>
    <div class="dash"></div>

    <div class="kv"><span>Inv No:</span><span class="bold">${escapeHtml(invoice.invoiceNumber)}</span></div>
    <div class="kv"><span>Order:</span><span>${escapeHtml(invoice.orderNumber)}</span></div>
    <div class="kv"><span>Date:</span><span>${escapeHtml(dateStr)}</span></div>
    <div class="kv"><span>Status:</span><span>${escapeHtml(String(invoice.orderStatus || '').replace(/_/g, ' ').toUpperCase())}</span></div>

    <div class="dash"></div>
    <div class="bold">BILL TO / SHIP TO:</div>
    <div>${escapeHtml(invoice.customer?.name || 'Customer')}</div>
    ${invoice.customer?.phone ? `<div>Ph: ${escapeHtml(invoice.customer.phone)}</div>` : ''}
    ${addrLines ? `<div>${addrLines}</div>` : ''}

    <div class="dash"></div>
    <table>
      <thead>
        <tr>
          <th>Item</th>
          <th class="c">Qty</th>
          <th class="r">Rate</th>
          <th class="r">Amt</th>
        </tr>
      </thead>
      <tbody>
        ${itemsHtml}
      </tbody>
    </table>

    <div class="dash"></div>
    <div class="kv"><span>Subtotal</span><span>${formatCurrencyHTML(invoice.totals?.subtotal)}</span></div>
    ${
      Number(invoice.totals?.discount) > 0
        ? `<div class="kv"><span>Discount</span><span>-${formatCurrencyHTML(invoice.totals.discount)}</span></div>`
        : ''
    }
    <div class="kv"><span>Shipping</span><span>${
      Number(invoice.totals?.shippingFee) === 0
        ? 'FREE'
        : formatCurrencyHTML(invoice.totals?.shippingFee)
    }</span></div>
    ${
      Number(invoice.totals?.gstAmount) > 0
        ? `<div class="kv"><span>GST (${invoice.store?.gstPercentage || 0}%)</span><span>${formatCurrencyHTML(
            invoice.totals.gstAmount
          )}</span></div>`
        : ''
    }
    <div class="double-dash"></div>
    <div class="kv grand-total">
      <span>TOTAL</span>
      <span>${formatCurrencyHTML(invoice.totals?.totalAmount)}</span>
    </div>
    <div class="double-dash"></div>

    <div class="kv"><span>Payment:</span><span>${escapeHtml(paymentLabel)}</span></div>
    <div class="kv"><span>Pay Status:</span><span>${escapeHtml(
      String(invoice.paymentStatus || '').toUpperCase()
    )}</span></div>
    ${
      invoice.razorpayPaymentId
        ? `<div class="kv"><span>Ref:</span><span>${escapeHtml(invoice.razorpayPaymentId)}</span></div>`
        : ''
    }

    <div class="footer">
      <div class="barcode-box">${escapeHtml(invoice.orderNumber)}</div>
      <p style="margin:6px 0 2px;">${escapeHtml(
        invoice.store?.footer || 'Thank you for choosing Baali Ayurveda!'
      )}</p>
      <div class="muted">Computer generated thermal receipt</div>
    </div>
  </div>
</body>
</html>`;
}

function buildPlainReceiptText(invoice) {
  const sep = '--------------------------------';
  const lines = [
    (invoice.store?.name || 'BAALI AYURVEDA').toUpperCase(),
    invoice.store?.address || '',
    invoice.store?.phone ? `Ph: ${invoice.store.phone}` : '',
    invoice.store?.gstin ? `GSTIN: ${invoice.store.gstin}` : '',
    sep,
    `Invoice: ${invoice.invoiceNumber}`,
    `Order  : ${invoice.orderNumber}`,
    `Date   : ${new Date(invoice.orderDate || Date.now()).toLocaleString('en-IN')}`,
    sep,
    `Customer: ${invoice.customer?.name || 'Customer'}`,
    invoice.customer?.phone ? `Phone   : ${invoice.customer.phone}` : '',
    sep,
    'ITEMS:',
    ...(invoice.items || []).map(
      (i) => `${i.name}\n  ${i.quantity} x ${formatCurrency(i.unitPrice)} = ${formatCurrency(i.lineTotal)}`
    ),
    sep,
    `Subtotal : ${formatCurrency(invoice.totals?.subtotal)}`,
    Number(invoice.totals?.discount) > 0 ? `Discount : -${formatCurrency(invoice.totals.discount)}` : '',
    `Shipping : ${Number(invoice.totals?.shippingFee) === 0 ? 'FREE' : formatCurrency(invoice.totals?.shippingFee)}`,
    Number(invoice.totals?.gstAmount) > 0 ? `GST      : ${formatCurrency(invoice.totals.gstAmount)}` : '',
    `TOTAL    : ${formatCurrency(invoice.totals?.totalAmount)}`,
    sep,
    `Payment  : ${String(invoice.paymentChannel || invoice.paymentMethod || 'cod').toUpperCase()} (${String(invoice.paymentStatus || '').toUpperCase()})`,
    invoice.store?.footer || 'Thank you for choosing Baali Ayurveda!',
  ];
  return lines.filter(Boolean).join('\n');
}

export function triggerThermalIframePrint(invoice, paperWidthMm = 80) {
  const html = buildThermalPrintHtml(invoice, paperWidthMm);
  const iframe = document.createElement('iframe');
  iframe.style.position = 'fixed';
  iframe.style.right = '0';
  iframe.style.bottom = '0';
  iframe.style.width = '0';
  iframe.style.height = '0';
  iframe.style.border = '0';

  let cleaned = false;
  const cleanup = () => {
    if (cleaned) return;
    cleaned = true;
    setTimeout(() => {
      if (iframe.parentNode) iframe.parentNode.removeChild(iframe);
    }, 1000);
  };

  iframe.onload = () => {
    try {
      iframe.contentWindow?.focus();
      iframe.contentWindow?.print();
    } finally {
      cleanup();
    }
  };

  document.body.appendChild(iframe);

  try {
    const doc = iframe.contentWindow.document;
    doc.open();
    doc.write(html);
    doc.close();
  } catch {
    cleanup();
  }

  setTimeout(cleanup, 15000);
}

export default function ThermalInvoiceModal({
  orderId,
  token,
  autoPrint = false,
  onClose,
}) {
  const [invoice, setInvoice] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [paperWidth, setPaperWidth] = useState(() => {
    try {
      return Number(localStorage.getItem('baali-thermal-width')) === 58 ? 58 : 80;
    } catch {
      return 80;
    }
  });
  const [copied, setCopied] = useState(false);
  const autoPrintedRef = useRef(false);

  useEffect(() => {
    if (!orderId) return;
    let cancelled = false;
    autoPrintedRef.current = false;
    setLoading(true);
    setError('');

    apiFetch(`/api/admin/orders/${orderId}/invoice`, { token })
      .then((res) => {
        if (!cancelled) setInvoice(res.data);
      })
      .catch((err) => {
        if (!cancelled) setError(err.message || 'Could not load invoice');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [orderId, token]);

  const handleWidthChange = (mm) => {
    setPaperWidth(mm);
    try {
      localStorage.setItem('baali-thermal-width', String(mm));
    } catch {
      // ignore storage errors
    }
  };

  const handlePrint = useCallback(() => {
    if (!invoice) return;
    triggerThermalIframePrint(invoice, paperWidth);
  }, [invoice, paperWidth]);

  useEffect(() => {
    if (autoPrint && invoice && !loading && !autoPrintedRef.current) {
      autoPrintedRef.current = true;
      handlePrint();
    }
  }, [autoPrint, invoice, loading, handlePrint]);

  const handleCopy = async () => {
    if (!invoice) return;
    try {
      await navigator.clipboard.writeText(buildPlainReceiptText(invoice));
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // ignore clipboard errors
    }
  };

  if (!orderId) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="bg-white rounded-2xl border border-gray-100 shadow-xl w-full max-w-lg max-h-[92vh] flex flex-col overflow-hidden">
        <div className="px-5 py-4 border-b border-gray-100 flex items-center justify-between bg-[#f8faf5]">
          <div className="flex items-center gap-2">
            <ReceiptText size={20} className="text-[#1f4e3b]" />
            <div>
              <h2 className="text-base font-bold text-[#1f4e3b]">Thermal Printer Invoice</h2>
              <p className="text-xs text-gray-500">Auto-prepared POS receipt ({paperWidth}mm)</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-full text-gray-500 hover:bg-gray-100"
            aria-label="Close invoice modal"
          >
            <X size={20} />
          </button>
        </div>

        <div className="px-5 py-3 border-b border-gray-100 flex flex-wrap items-center justify-between gap-2 bg-gray-50">
          <div className="flex items-center gap-2 text-xs">
            <span className="font-medium text-gray-600">Roll Width:</span>
            {[80, 58].map((mm) => (
              <button
                key={mm}
                type="button"
                onClick={() => handleWidthChange(mm)}
                className={`px-3 py-1 rounded-full font-semibold transition-colors ${
                  paperWidth === mm
                    ? 'bg-[#1f4e3b] text-white'
                    : 'bg-white border border-gray-200 text-gray-700 hover:bg-gray-100'
                }`}
              >
                {mm}mm
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleCopy}
              disabled={!invoice}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium border border-gray-200 bg-white text-gray-700 hover:bg-gray-100 disabled:opacity-50"
            >
              {copied ? <Check size={14} className="text-emerald-600" /> : <Copy size={14} />}
              {copied ? 'Copied' : 'Copy Text'}
            </button>
            <button
              type="button"
              onClick={handlePrint}
              disabled={!invoice}
              className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full text-xs font-semibold bg-[#1f4e3b] hover:bg-[#153629] text-white disabled:opacity-50"
            >
              <Printer size={14} /> Print Thermal
            </button>
          </div>
        </div>

        <div className="p-3 sm:p-5 overflow-y-auto bg-[#eceae4] flex justify-center">
          {loading ? (
            <div className="py-12 flex items-center gap-2 text-sm text-gray-600">
              <Loader2 size={18} className="animate-spin" /> Preparing thermal invoice...
            </div>
          ) : error ? (
            <div className="py-10 text-center text-sm text-red-600">{error}</div>
          ) : invoice ? (
            <div
              className={`bg-white text-black shadow-md p-4 font-mono border border-gray-200 max-w-full ${
                paperWidth === 58 ? 'w-[240px] text-[11px]' : 'w-[310px] text-[12px]'
              } leading-snug`}
            >
              <div className="text-center">
                <p className="font-bold text-sm uppercase tracking-wide">
                  {invoice.store?.name || 'Baali Ayurveda'}
                </p>
                {invoice.store?.address && <p className="text-[11px]">{invoice.store.address}</p>}
                {invoice.store?.phone && <p className="text-[11px]">Ph: {invoice.store.phone}</p>}
                {invoice.store?.gstin && <p className="text-[11px]">GSTIN: {invoice.store.gstin}</p>}
              </div>

              <div className="border-t-2 border-dashed border-black my-2" />
              <p className="text-center font-bold">TAX / RETAIL INVOICE</p>
              <div className="border-t border-dashed border-black my-2" />

              <div className="space-y-0.5 text-[11px]">
                <div className="flex justify-between gap-2">
                  <span>Inv No:</span>
                  <span className="font-bold">{invoice.invoiceNumber}</span>
                </div>
                <div className="flex justify-between gap-2">
                  <span>Order:</span>
                  <span>{invoice.orderNumber}</span>
                </div>
                <div className="flex justify-between gap-2">
                  <span>Date:</span>
                  <span>
                    {new Date(invoice.orderDate || invoice.invoicePreparedAt).toLocaleString('en-IN', {
                      day: '2-digit',
                      month: 'short',
                      year: '2-digit',
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </span>
                </div>
                <div className="flex justify-between gap-2">
                  <span>Status:</span>
                  <span>{String(invoice.orderStatus || '').replace(/_/g, ' ').toUpperCase()}</span>
                </div>
              </div>

              <div className="border-t border-dashed border-black my-2" />
              <div className="text-[11px]">
                <p className="font-bold">BILL TO / SHIP TO:</p>
                <p>{invoice.customer?.name}</p>
                {invoice.customer?.phone && <p>Ph: {invoice.customer.phone}</p>}
                {invoice.customer?.shippingAddress && (
                  <p className="break-words">
                    {[
                      invoice.customer.shippingAddress.addressLine1,
                      invoice.customer.shippingAddress.addressLine2,
                      [
                        invoice.customer.shippingAddress.city,
                        invoice.customer.shippingAddress.state,
                        invoice.customer.shippingAddress.pincode,
                      ]
                        .filter(Boolean)
                        .join(', '),
                    ]
                      .filter(Boolean)
                      .join(', ')}
                  </p>
                )}
              </div>

              <div className="border-t border-dashed border-black my-2" />
              <table className="w-full text-[11px]">
                <thead>
                  <tr className="border-b border-dashed border-black">
                    <th className="text-left py-1">Item</th>
                    <th className="text-center py-1">Qty</th>
                    <th className="text-right py-1">Rate</th>
                    <th className="text-right py-1">Amt</th>
                  </tr>
                </thead>
                <tbody>
                  {(invoice.items || []).map((item, idx) => (
                    <React.Fragment key={`${item.name}-${idx}`}>
                      <tr>
                        <td colSpan={4} className="pt-1.5 font-semibold break-words">
                          {item.name}
                        </td>
                      </tr>
                      <tr className="border-b border-dotted border-gray-300">
                        <td />
                        <td className="text-center pb-1">{item.quantity}</td>
                        <td className="text-right pb-1">{Number(item.unitPrice).toFixed(2)}</td>
                        <td className="text-right pb-1 font-bold">
                          {Number(item.lineTotal).toFixed(2)}
                        </td>
                      </tr>
                    </React.Fragment>
                  ))}
                </tbody>
              </table>

              <div className="border-t border-dashed border-black my-2" />
              <div className="space-y-0.5 text-[11px]">
                <div className="flex justify-between">
                  <span>Subtotal</span>
                  <span>{formatCurrency(invoice.totals?.subtotal)}</span>
                </div>
                {Number(invoice.totals?.discount) > 0 && (
                  <div className="flex justify-between">
                    <span>Discount</span>
                    <span>-{formatCurrency(invoice.totals.discount)}</span>
                  </div>
                )}
                <div className="flex justify-between">
                  <span>Shipping</span>
                  <span>
                    {Number(invoice.totals?.shippingFee) === 0
                      ? 'FREE'
                      : formatCurrency(invoice.totals?.shippingFee)}
                  </span>
                </div>
                {Number(invoice.totals?.gstAmount) > 0 && (
                  <div className="flex justify-between">
                    <span>GST ({invoice.store?.gstPercentage || 0}%)</span>
                    <span>{formatCurrency(invoice.totals.gstAmount)}</span>
                  </div>
                )}
              </div>

              <div className="border-t-2 border-dashed border-black my-2" />
              <div className="flex justify-between font-bold text-sm">
                <span>TOTAL</span>
                <span>{formatCurrency(invoice.totals?.totalAmount)}</span>
              </div>
              <div className="border-t-2 border-dashed border-black my-2" />

              <div className="space-y-0.5 text-[11px]">
                <div className="flex justify-between">
                  <span>Payment:</span>
                  <span>
                    {invoice.paymentMethod === 'online'
                      ? String(invoice.paymentChannel || 'ONLINE').toUpperCase()
                      : 'COD'}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span>Pay Status:</span>
                  <span>{String(invoice.paymentStatus || '').toUpperCase()}</span>
                </div>
              </div>

              <div className="text-center mt-3 text-[11px]">
                <div className="inline-block border border-black px-2 py-0.5 font-bold tracking-widest mb-1.5">
                  {invoice.orderNumber}
                </div>
                <p>{invoice.store?.footer || 'Thank you for choosing Baali Ayurveda!'}</p>
              </div>
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}
