const { chromium } = require('playwright');
const fs = require('fs');
const [,, enjin, tambahan, keluar] = process.argv;
const SD = __dirname;
const html = `<!doctype html><meta charset=utf-8><style>${fs.readFileSync(SD+'/surat-asas.css','utf8')}${tambahan==='-'?'':fs.readFileSync(tambahan,'utf8')}</style>
<body><div class=pages id=out></div>
<img hidden id=img-jata src="data:image/gif;base64,R0lGODlhAQABAAAAACw="><img hidden id=img-logo-mara src="data:image/gif;base64,R0lGODlhAQABAAAAACw="><img hidden id=img-logo-mrsm src="data:image/gif;base64,R0lGODlhAQABAAAAACw=">
<script>${fs.readFileSync(enjin,'utf8')}</script>`;
const cfg = { namaMaktab1:'MAKTAB RENDAH SAINS MARA', alamatMaktab:'Sultan Azlan Shah\nKM 13, Jalan Kuala Kangsar – Gerik\n33020 Kuala Kangsar\nPerak', tel:'05-7524900', faks:'05-7524901', web:'www.mara.gov.my',
 slogan:'"MALAYSIA MADANI"\n"BERKHIDMAT UNTUK NEGARA"\n"LUAR BANDAR SEJAHTERA"', penandatangan:'KHAIRIL AZRI BIN MOHD HABIBOLLAH', jawatanTtd:'Pengetua\nMRSM Sultan Azlan Shah Kuala Kangsar\nb.p Ketua Pengarah MARA',
 formatFail:'400-5/7/1/{TAHUN}({BIL})', frasaIkat:'MRSM Sultan Azlan Shah\nMaktab Rendah Sains MARA\nKuala Kangsar\nRinggit Malaysia', formatSH:'MARA/MRSMSAS/SH : 178/{TAHUN}/{BIL4}',
 skLT:'Ketua Eksekutif\nLembaga Pembangunan Industri Pembinaan Malaysia\nTingkat 11, CIDB 520, The MET Corporate Towers\nNo 20 Jalan Dutamas 2\n50480 KUALA LUMPUR\n\nPengarah\nBahagian Pendidikan Menengah, MARA\n\nPengarah\nPejabat MARA Negeri Perak',
 skSH:'Ketua Setiausaha Perbendaharaan\nBahagian Perolehan Kerajaan\n\nPengarah\nPejabat MARA Negeri Perak' };
const base = { id:'x', tahun:2027, bil:2, jenis:'LT', tarikhSurat:'2027-01-11', hijri:'1 Syaaban 1448H', status:'Dikeluarkan',
 kontraktor:{nama:'TRIPLE Q MAJU ENTERPRISE', alamat:'No. 12, Jalan Perindustrian 3,\nTaman Perindustrian Kepong,\n52200 Kuala Lumpur', tel:'03-62741234', faks:'03-62741235', emel:'triple.q@gmail.com', up:''},
 gred:'B04', kategori:'B', khusus:'B04', nilai:3675, mula:'2027-01-18', tempoh:4, tempohUnit:'minggu', siap:'2027-02-15', dlp:2, insKerja:3675, insKerjaHingga:'2027-03-15', insAwam:10000, insAwamHingga:'2027-04-15', sh:{} };
const T = (n) => ('CADANGAN KERJA-KERJA MENAIK TARAF DAN PENYELENGGARAAN BERKALA BANGUNAN ASRAMA PUTERA SERTA KERJA-KERJA BERKAITAN DI MAKTAB RENDAH SAINS MARA SULTAN AZLAN SHAH KUALA KANGSAR PERAK DARUL RIDZUAN ').repeat(n).trim();
const kes = [
  ['LT pendek', {...base, tajuk:'KERJA PENYELENGGARAAN LOJI KUMBAHAN STP DI MRSM SULTAN AZLAN SHAH, KUALA KANGSAR, PERAK.'}],
  ['LT ~4 baris', {...base, tajuk:T(1)}],
  ['LT ~6 baris', {...base, tajuk:T(2).slice(0,520)}],
  ['LT ~8 baris', {...base, tajuk:T(3).slice(0,700)}],
  ['LT ~12 baris', {...base, tajuk:T(4).slice(0,1000)}],
  ['SH pendek', {...base, jenis:'SH', nilai:88500, noSH:'MARA/MRSMSAS/SH : 178/2027/0001', insKerja:88500, insAwam:25000, tajuk:'CADANGAN KERJA-KERJA MENAIK TARAF TANDAS ASRAMA PUTERA DI MRSM SULTAN AZLAN SHAH', sh:{ssmNo:'12345-A',ppkNo:'0120000-PR123456',ppkHingga:'2028-01-01'}}],
  ['SH ~8 baris', {...base, jenis:'SH', nilai:88500, noSH:'MARA/MRSMSAS/SH : 178/2027/0001', insKerja:88500, insAwam:25000, tajuk:T(3).slice(0,700), sh:{ssmNo:'12345-A',ppkNo:'0120000-PR123456',ppkHingga:'2028-01-01'}}],
];
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport:{width:1000,height:1200} });
  p.on('pageerror', e => console.log('PAGEERR', e.message)); p.on('console', m => { if (m.type()==='error') console.log('CONSOLE', m.text()); });
  await p.setContent(html); await p.evaluate(() => document.fonts.ready);
  const hasil = [];
  for (const [nama, r] of kes) {
    const o = await p.evaluate(([r,cfg]) => { const out=document.getElementById('out'); out.innerHTML = SURAT.render(r,cfg);
      const pgs=[...out.querySelectorAll('.page')];
      return { n: pgs.length, limpah: pgs.filter(x=>x.classList.contains('limpah')).length, mpt: pgs.map(x=>(x.className.match(/mpt(\d)/)||[,0])[1]).join(''),
        lampHdr: [...out.querySelectorAll('.lamp-hdr')].slice(0,1).map(h=>h.innerText.replace(/\n/g,' | ')) , tajukLamp: pgs.map(x=>x.querySelector('.lamp-tajuk')?.textContent||'').filter(Boolean).join(',') }; }, [r,cfg]);
    hasil.push([nama,o]); console.log(nama.padEnd(14), JSON.stringify(o));
    if (keluar && nama===process.env.SS) { await p.screenshot({path:keluar, fullPage:true}); }
  }
  await b.close();
})();
