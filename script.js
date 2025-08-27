// Função utilitária para formatar campos EMV
function tlv(id, value) {
  const len = String(value.length).padStart(2, "0");
  return id + len + value;
}

// CRC16-CCITT
function crc16(payload) {
  let crc = 0xffff;
  for (let i = 0; i < payload.length; i++) {
    crc ^= payload.charCodeAt(i) << 8;
    for (let j = 0; j < 8; j++) {
      if (crc & 0x8000) crc = (crc << 1) ^ 0x1021;
      else crc <<= 1;
      crc &= 0xffff;
    }
  }
  return crc.toString(16).toUpperCase().padStart(4, "0");
}

// Monta o payload PIX
function buildPixPayload({ key, name, city, amount, description, txid }) {
  name = (name || "NOME").toUpperCase().slice(0, 25);
  city = (city || "BRASILIA").toUpperCase().slice(0, 15);
  key = (key || "").trim();
  description = (description || "").trim().slice(0, 80);
  txid = (txid || "***").trim().slice(0, 25);

  const id00 = tlv("00", "01");
  const id01 = tlv("01", "11");
  const gui = tlv("00", "br.gov.bcb.pix");
  const k = tlv("01", key);
  const desc = description ? tlv("02", description) : "";
  const id26 = tlv("26", gui + k + desc);
  const id52 = tlv("52", "0000");
  const id53 = tlv("53", "986");
  const id54 = amount ? tlv("54", String(parseFloat(amount).toFixed(2))) : "";
  const id58 = tlv("58", "BR");
  const id59 = tlv("59", name);
  const id60 = tlv("60", city);
  const tx = tlv("05", txid);
  const id62 = tlv("62", tx);

  const withoutCRC =
    id00 +
    id01 +
    id26 +
    id52 +
    id53 +
    id54 +
    id58 +
    id59 +
    id60 +
    id62 +
    "63" +
    "04";
  const crc = crc16(withoutCRC);

  return withoutCRC + crc;
}

// DOM
const qrcodeEl = document.getElementById("qrcode");
const payloadEl = document.getElementById("payload");
let qrcode;

function generate() {
  const data = {
    key: document.getElementById("pixKey").value,
    name: document.getElementById("name").value || "NOME",
    city: document.getElementById("city").value || "BRASILIA",
    amount: document.getElementById("amount").value,
    description: document.getElementById("description").value,
    txid: document.getElementById("txid").value || "***",
  };

  if (!data.key) return alert("Informe a chave PIX.");
  if (!data.name) return alert("Informe o nome.");
  if (!data.city) return alert("Informe a cidade.");

  const payload = buildPixPayload(data);
  payloadEl.value = payload;

  qrcodeEl.innerHTML = "";
  qrcode = new QRCode(qrcodeEl, {
    text: payload,
    width: 256,
    height: 256,
    correctLevel: QRCode.CorrectLevel.M,
  });
}

function copyPayload() {
  payloadEl.select();
  document.execCommand("copy");
  alert("Payload copiado!");
}

function downloadPNG() {
  const img = qrcodeEl.querySelector("img");
  const canvas = qrcodeEl.querySelector("canvas");
  let dataURL = null;

  if (canvas) {
    dataURL = canvas.toDataURL("image/png");
  } else if (img) {
    const c = document.createElement("canvas");
    c.width = img.naturalWidth || 256;
    c.height = img.naturalHeight || 256;
    const ctx = c.getContext("2d");
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, c.width, c.height);
    ctx.drawImage(img, 0, 0, c.width, c.height);
    dataURL = c.toDataURL("image/png");
  } else {
    return alert("Gere o QR primeiro.");
  }

  const a = document.createElement("a");
  a.href = dataURL;
  a.download = "pix-qrcode.png";
  a.click();
}

function resetAll() {
  document.querySelectorAll("input").forEach((inp) => (inp.value = ""));
  payloadEl.value = "";
  qrcodeEl.innerHTML = "";
}

document.getElementById("btnGenerate").addEventListener("click", generate);
document.getElementById("btnCopy").addEventListener("click", copyPayload);
document.getElementById("btnDownload").addEventListener("click", downloadPNG);
document.getElementById("btnReset").addEventListener("click", resetAll);
