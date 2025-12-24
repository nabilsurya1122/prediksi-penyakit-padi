const fileInput = document.getElementById('fileInput');
const preview = document.getElementById('preview');
const analyzeBtn = document.getElementById('analyzeBtn');
const canvas = document.getElementById('work');
const resultBox = document.getElementById('result');
let lastImage = null;

// Load image dan tampilkan preview
fileInput.addEventListener('change', async (e) => {
  const file = e.target.files && e.target.files[0];
  if(!file) return;
  const url = URL.createObjectURL(file);
  lastImage = await loadImage(url);
  showPreview(lastImage);
  URL.revokeObjectURL(url);
  resultBox.innerHTML = '<div class="small">Foto siap dianalisis — klik Analisis.</div>';
});

// Klik analisis
analyzeBtn.addEventListener('click', () => {
  if(!lastImage){
    resultBox.innerHTML = '<div class="small">Silakan unggah foto terlebih dahulu.</div>';
    return;
  }
  const check = checkIfPaddy(lastImage);
  if (!check.isPaddy) {
    resultBox.innerHTML = `<div class="small" style="color:red;">
      ⚠️ Gambar bukan tanaman padi.<br>
      Ciri terdeteksi: ${check.reason}
    </div>`;
  } else {
    const analysis = analyzeImage(lastImage);
    renderResult(analysis);
  }
});

function loadImage(src){
  return new Promise((res, rej)=>{
    const img = new Image();
    img.onload = ()=>res(img);
    img.onerror = rej;
    img.src = src;
  });
}

function showPreview(img){
  preview.innerHTML = '';
  const el = document.createElement('img');
  el.src = img.src;
  preview.appendChild(el);
}

// Deteksi kasar: apakah foto mirip padi (warna hijau dominan)
function checkIfPaddy(img){
  const ctx = canvas.getContext('2d');
  const w = 200, h = 200;
  canvas.width = w; canvas.height = h;
  ctx.drawImage(img, 0, 0, w, h);
  const data = ctx.getImageData(0, 0, w, h).data;
  let greenPixels = 0, total = 0;

  for(let i=0;i<data.length;i+=4){
    const r=data[i], g=data[i+1], b=data[i+2];
    if(g > r && g > b && g > 80) greenPixels++;
    total++;
  }

  const ratio = greenPixels / total;
  if (ratio < 0.25) {
    return {isPaddy:false, reason:"Warna hijau terlalu sedikit"};
  }
  return {isPaddy:true};
}

// Analisis sederhana penyakit
function analyzeImage(img){
  const ctx = canvas.getContext('2d');
  const w = 400, h = 400;
  canvas.width = w; canvas.height = h;
  ctx.drawImage(img, 0, 0, w, h);
  const data = ctx.getImageData(0, 0, w, h).data;

  let dark=0, yellow=0, brown=0, count=0;
  for(let i=0;i<data.length;i+=4){
    const r=data[i], g=data[i+1], b=data[i+2];
    count++;
    const bright=(r+g+b)/3;
    if(bright<50) dark++;
    if(r>150 && g>130 && b<120) yellow++;
    if(r>110 && g<120 && b<100) brown++;
  }

  const pDark=dark/count, pYellow=yellow/count, pBrown=brown/count;
  let result='Kondisi normal';
  let reason='Tidak ada gejala signifikan';
  if(pYellow>0.05) {result='Bacterial leaf blight'; reason='Area kuning luas terdeteksi';}
  else if(pBrown>0.03) {result='Brown spot'; reason='Terdeteksi bercak coklat';}
  else if(pDark>0.03 && pBrown>0.02) {result='Blast'; reason='Area gelap dan bercak terdeteksi';}

  return {disease:result, reason};
}

function renderResult(analysis){
  resultBox.innerHTML = `
    <div class="disease-name">${analysis.disease}</div>
    <div class="small" style="margin-top:6px">${analysis.reason}</div>
  `;
}
