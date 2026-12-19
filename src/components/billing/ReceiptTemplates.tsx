"use client";
// Three real-lab-style receipt templates sharing ONE data shape. The preview in Receipt Settings and the
// printed output MUST use these same components so what you preview is what prints.
// Lab identity fields (name, logo, address, city, phone) come from the protected `labs` record: never from receipt settings.
import "./receipt.css";

export type ReceiptTemplateId = "thermal" | "invoice" | "fullpage";
export type ReceiptFormat = "thermal80" | "a5" | "a4";
export type PaymentStatus = "Paid" | "Partially Paid" | "Unpaid";
export type ReceiptData = {
  lab: { name: string; address: string; city: string; phone: string; email?: string; logoUrl?: string; licenseNo?: string };
  invoice: { no: string; issuedAt: string; paymentMethod: string; paymentStatus: PaymentStatus; cashier?: string };
  patient: { name: string; patientId: string; age: string; gender: string; phone: string; address?: string; referredBy?: string; category: "Walk-in" | "Referred"; registeredAt: string; clinicalInfo?: string };
  items: { name: string; department: string; qty: number; price: number; eta?: string }[];
  totals: { subtotal: number; discount: number; total: number; paid: number; balance: number };
  footer: { terms: string[]; instructions?: string; thankYou: string; signatoryName?: string; signatoryTitle?: string };
  qrDataUrl?: string; // generate with the `qrcode` package from the invoice verification link
  currency?: string;
};

export const TEMPLATE_INFO: Record<ReceiptTemplateId, { label: string; formats: ReceiptFormat[]; blurb: string }> = {
  thermal: { label: "Compact Thermal Receipt", formats: ["thermal80"], blurb: "80 mm roll printer: centred logo, narrow single column." },
  invoice: { label: "Diagnostic Invoice (Letterhead)", formats: ["a5", "a4"], blurb: "Logo left, lab details right, patient and invoice boxes, test table." },
  fullpage: { label: "Full-Page Premium Receipt", formats: ["a4"], blurb: "Header band, patient grid, tests grouped by department, QR, instructions, signature." },
};

const money = (n: number, c = "PKR") => `${c} ${Math.round(n).toLocaleString("en-US")}`;
const LabHead = ({ d, center }: { d: ReceiptData; center?: boolean }) => (
  <div className={"rc-head" + (center ? " c" : "")}>
    {d.lab.logoUrl ? <img className="rc-logo" src={d.lab.logoUrl} alt="" /> : null}
    <div>
      <h1>{d.lab.name}</h1>
      <p>{d.lab.address}{d.lab.city ? ", " + d.lab.city : ""}</p>
      <p>Tel: {d.lab.phone}{d.lab.email ? " · " + d.lab.email : ""}</p>
      {d.lab.licenseNo ? <p>Reg. No: {d.lab.licenseNo}</p> : null}
    </div>
  </div>
);
const Status = ({ s }: { s: PaymentStatus }) => <span className={"rc-stamp " + s.replace(/\s/g, "").toLowerCase()}>{s}</span>;
const Footer = ({ d }: { d: ReceiptData }) => (
  <div className="rc-foot">
    {d.footer.instructions ? <p className="rc-ins"><b>Instructions:</b> {d.footer.instructions}</p> : null}
    {d.footer.terms.length ? <ol className="rc-terms">{d.footer.terms.map((x, i) => <li key={i}>{x}</li>)}</ol> : null}
    <p className="rc-thanks">{d.footer.thankYou}</p>
    <div className="rc-sign"><span /><small>{d.footer.signatoryName || "Authorized Signature"}{d.footer.signatoryTitle ? " · " + d.footer.signatoryTitle : ""}</small></div>
  </div>
);

function Thermal({ d }: { d: ReceiptData }) {
  const c = d.currency;
  return (
    <div className="rc rc-thermal">
      <LabHead d={d} center />
      <hr />
      <div className="rc-kv"><span>Invoice</span><b>{d.invoice.no}</b></div>
      <div className="rc-kv"><span>Date</span><b>{d.invoice.issuedAt}</b></div>
      <div className="rc-kv"><span>Patient</span><b>{d.patient.name}</b></div>
      <div className="rc-kv"><span>ID / Age / Sex</span><b>{d.patient.patientId} · {d.patient.age} · {d.patient.gender}</b></div>
      {d.patient.referredBy ? <div className="rc-kv"><span>Ref. by</span><b>{d.patient.referredBy}</b></div> : null}
      <hr />
      {d.items.map((it, i) => (<div className="rc-line" key={i}><span>{it.qty > 1 ? it.qty + " x " : ""}{it.name}</span><b>{money(it.price * it.qty, c)}</b></div>))}
      <hr />
      <div className="rc-kv"><span>Subtotal</span><b>{money(d.totals.subtotal, c)}</b></div>
      {d.totals.discount ? <div className="rc-kv"><span>Discount</span><b>- {money(d.totals.discount, c)}</b></div> : null}
      <div className="rc-kv big"><span>Total</span><b>{money(d.totals.total, c)}</b></div>
      <div className="rc-kv"><span>Paid ({d.invoice.paymentMethod})</span><b>{money(d.totals.paid, c)}</b></div>
      <div className="rc-kv"><span>Balance</span><b>{money(d.totals.balance, c)}</b></div>
      <div className="rc-center"><Status s={d.invoice.paymentStatus} /></div>
      <hr />
      <Footer d={d} />
    </div>
  );
}

function Invoice({ d }: { d: ReceiptData }) {
  const c = d.currency;
  return (
    <div className="rc rc-invoice">
      <div className="rc-top"><LabHead d={d} /><div className="rc-inv"><h2>INVOICE / RECEIPT</h2><p>No: <b>{d.invoice.no}</b></p><p>{d.invoice.issuedAt}</p><Status s={d.invoice.paymentStatus} /></div></div>
      <div className="rc-boxes">
        <div className="rc-box"><h4>Patient</h4><p><b>{d.patient.name}</b></p><p>ID: {d.patient.patientId}</p><p>{d.patient.age} · {d.patient.gender}</p><p>{d.patient.phone}</p>{d.patient.address ? <p>{d.patient.address}</p> : null}</div>
        <div className="rc-box"><h4>Registration</h4><p>Category: {d.patient.category}</p><p>Referred by: {d.patient.referredBy || "Self"}</p><p>Registered: {d.patient.registeredAt}</p>{d.patient.clinicalInfo ? <p>Clinical: {d.patient.clinicalInfo}</p> : null}</div>
      </div>
      <table className="rc-table"><thead><tr><th>#</th><th>Test</th><th>Department</th><th>Report ETA</th><th>Qty</th><th className="r">Amount</th></tr></thead>
        <tbody>{d.items.map((it, i) => (<tr key={i}><td>{i + 1}</td><td>{it.name}</td><td>{it.department}</td><td>{it.eta || "-"}</td><td>{it.qty}</td><td className="r">{money(it.price * it.qty, c)}</td></tr>))}</tbody></table>
      <div className="rc-sum">
        <div className="rc-kv"><span>Subtotal</span><b>{money(d.totals.subtotal, c)}</b></div>
        <div className="rc-kv"><span>Discount</span><b>- {money(d.totals.discount, c)}</b></div>
        <div className="rc-kv big"><span>Total</span><b>{money(d.totals.total, c)}</b></div>
        <div className="rc-kv"><span>Paid · {d.invoice.paymentMethod}</span><b>{money(d.totals.paid, c)}</b></div>
        <div className="rc-kv"><span>Balance due</span><b>{money(d.totals.balance, c)}</b></div>
      </div>
      <Footer d={d} />
    </div>
  );
}

function FullPage({ d }: { d: ReceiptData }) {
  const c = d.currency;
  const groups = d.items.reduce<Record<string, ReceiptData["items"]>>((m, it) => { (m[it.department] ||= []).push(it); return m; }, {});
  return (
    <div className="rc rc-full">
      <div className="rc-band"><LabHead d={d} center /></div>
      <div className="rc-meta">
        <div><small>Invoice No.</small><b>{d.invoice.no}</b></div><div><small>Date and time</small><b>{d.invoice.issuedAt}</b></div>
        <div><small>Payment</small><b>{d.invoice.paymentMethod}</b></div><div><small>Status</small><Status s={d.invoice.paymentStatus} /></div>
        {d.qrDataUrl ? <img className="rc-qr" src={d.qrDataUrl} alt="Invoice QR" /> : null}
      </div>
      <h3 className="rc-sec">Patient details</h3>
      <div className="rc-grid">
        <div><small>Name</small><b>{d.patient.name}</b></div><div><small>Patient ID</small><b>{d.patient.patientId}</b></div>
        <div><small>Age / Gender</small><b>{d.patient.age} / {d.patient.gender}</b></div><div><small>Contact</small><b>{d.patient.phone}</b></div>
        <div><small>Category</small><b>{d.patient.category}</b></div><div><small>Referred by</small><b>{d.patient.referredBy || "Self"}</b></div>
        <div><small>Registered</small><b>{d.patient.registeredAt}</b></div><div><small>Address</small><b>{d.patient.address || "-"}</b></div>
        {d.patient.clinicalInfo ? <div className="wide"><small>Clinical information</small><b>{d.patient.clinicalInfo}</b></div> : null}
      </div>
      <h3 className="rc-sec">Tests ordered</h3>
      {Object.entries(groups).map(([dept, items]) => (
        <div key={dept} className="rc-dept"><h4>{dept}</h4>
          {items.map((it, i) => (<div className="rc-line" key={i}><span>{it.name}<small>{it.eta ? "Report in " + it.eta : ""}</small></span><b>{it.qty > 1 ? it.qty + " x " : ""}{money(it.price * it.qty, c)}</b></div>))}
        </div>))}
      <div className="rc-sum">
        <div className="rc-kv"><span>Subtotal</span><b>{money(d.totals.subtotal, c)}</b></div>
        <div className="rc-kv"><span>Discount</span><b>- {money(d.totals.discount, c)}</b></div>
        <div className="rc-kv big"><span>Total</span><b>{money(d.totals.total, c)}</b></div>
        <div className="rc-kv"><span>Amount paid</span><b>{money(d.totals.paid, c)}</b></div>
        <div className="rc-kv"><span>Outstanding balance</span><b>{money(d.totals.balance, c)}</b></div>
      </div>
      <Footer d={d} />
    </div>
  );
}

export function Receipt({ template, data }: { template: ReceiptTemplateId; data: ReceiptData }) {
  return template === "thermal" ? <Thermal d={data} /> : template === "invoice" ? <Invoice d={data} /> : <FullPage d={data} />;
}

const PAGE: Record<ReceiptFormat, string> = { thermal80: "80mm auto; margin: 3mm", a5: "A5 portrait; margin: 8mm", a4: "A4 portrait; margin: 12mm" };
/** Browsers can't switch @page size per element, so inject it right before printing. Call after checking the format is allowed. */
export function printReceipt(format: ReceiptFormat) {
  const s = document.createElement("style");
  s.id = "rc-page"; s.textContent = `@page{size:${PAGE[format]}}`;
  document.head.appendChild(s);
  document.body.setAttribute("data-printing", "receipt");
  const done = () => { s.remove(); document.body.removeAttribute("data-printing"); window.removeEventListener("afterprint", done); };
  window.addEventListener("afterprint", done);
  window.print();
}
