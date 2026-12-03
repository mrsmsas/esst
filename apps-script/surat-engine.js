/* =========================================================
   eSST MRSM SAS — Enjin surat SST v2.1 (penomboran halaman automatik)
   Format diselaraskan dengan SST 2026 (Word): Calibri 12pt, jarak baris 1.15,
   margin A4 atas 20 · kanan 20 · bawah 10 · kiri 23 mm, kepala surat Arial.
   Kandungan dibina sebagai "blok"; penomboran halaman mengalirkan blok ke halaman
   baharu, memecah perenggan panjang, dan tidak meninggalkan tajuk di hujung halaman.

   v2.1 (pembetulan):
   1. Tajuk lampiran (LAMPIRAN B dsb.) kini berada DI ATAS "No. Lantikan Terus (Kerja)" / "No. Sebut Harga".
   2. Bilangan helaian kekal (LT lalai 7 helai) walaupun tajuk kerja panjang (> 4 baris):
      jika satu bahagian (surat / Lampiran A / B / C) melebihi bilangan helaian asasnya,
      jarak baris kosong dimampatkan secara berperingkat (mpt1 → mpt3) supaya muat semula,
      dan helaian terakhir tidak lari ke helaian tambahan.
   ========================================================= */
(function () {
  const BULAN = ['Januari','Februari','Mac','April','Mei','Jun','Julai','Ogos','September','Oktober','November','Disember'];
  const BULAN_H = ['Muharam','Safar','Rabiulawal','Rabiulakhir','Jamadilawal','Jamadilakhir','Rejab','Syaaban','Ramadan','Syawal','Zulkaedah','Zulhijjah'];
  const SA = ['','Satu','Dua','Tiga','Empat','Lima','Enam','Tujuh','Lapan','Sembilan'];

  const U = {
    esc(s) { return String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])); },
    nl(s) { return U.esc(s).replace(/\n/g, '<br>'); },
    pad(n, l = 3) { return String(n ?? '').padStart(l, '0'); },
    rm(n) { return (Number(n) || 0).toLocaleString('en-MY', { minimumFractionDigits: 2, maximumFractionDigits: 2 }); },
    parse(iso) { if (!iso || !/^\d{4}-\d{2}-\d{2}$/.test(iso)) return null; const [y, m, d] = iso.split('-').map(Number); return new Date(Date.UTC(y, m - 1, d)); },
    iso(dt) { return dt.toISOString().slice(0, 10); },
    today() { const d = new Date(); return `${d.getFullYear()}-${U.pad(d.getMonth() + 1, 2)}-${U.pad(d.getDate(), 2)}`; },
    addDays(iso, n) { const d = U.parse(iso); if (!d) return ''; d.setUTCDate(d.getUTCDate() + Number(n || 0)); return U.iso(d); },
    addMonths(iso, n) {
      const d = U.parse(iso); if (!d) return '';
      const day = d.getUTCDate(); d.setUTCDate(1); d.setUTCMonth(d.getUTCMonth() + Number(n || 0));
      const last = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0)).getUTCDate();
      d.setUTCDate(Math.min(day, last)); return U.iso(d);
    },
    diffDays(a, b) { const x = U.parse(a), y = U.parse(b); return x && y ? Math.round((y - x) / 864e5) : null; },
    dmy(iso) { if (!iso) return '……………'; const [y, m, d] = iso.split('-'); return `${d}/${m}/${y}`; },
    panjang(iso) { const d = U.parse(iso); return d ? `${d.getUTCDate()} ${BULAN[d.getUTCMonth()]} ${d.getUTCFullYear()}` : '……………'; },
    hijri(iso) {
      const d = U.parse(iso); if (!d) return '';
      try {
        const f = new Intl.DateTimeFormat('en-u-ca-islamic-umalqura-nu-latn', { day: 'numeric', month: 'numeric', year: 'numeric', timeZone: 'UTC' });
        const p = {}; f.formatToParts(d).forEach(x => p[x.type] = x.value);
        return `${parseInt(p.day, 10)} ${BULAN_H[parseInt(p.month, 10) - 1]} ${parseInt(p.year, 10)}H`;
      } catch (e) { return ''; }
    },
    kata(n) {
      n = Math.floor(Number(n) || 0);
      if (n === 0) return 'Kosong';
      const bawah1000 = (x) => {
        const o = []; const r = Math.floor(x / 100), b = x % 100;
        if (r) o.push(SA[r] + ' Ratus');
        if (b) {
          if (b < 10) o.push(SA[b]);
          else if (b === 10) o.push('Sepuluh');
          else if (b === 11) o.push('Sebelas');
          else if (b < 20) o.push(SA[b - 10] + ' Belas');
          else { o.push(SA[Math.floor(b / 10)] + ' Puluh'); if (b % 10) o.push(SA[b % 10]); }
        }
        return o.join(' ');
      };
      const parts = [];
      for (const [v, w] of [[1e9, 'Bilion'], [1e6, 'Juta'], [1e3, 'Ribu']]) {
        const q = Math.floor(n / v); if (q) { parts.push(bawah1000(q) + ' ' + w); n %= v; }
      }
      if (n) parts.push(bawah1000(n));
      return parts.join(' ');
    },
    ringgitKata(x) {
      const sen100 = Math.round((Number(x) || 0) * 100);
      const rm = Math.floor(sen100 / 100), sen = sen100 % 100;
      let t = U.kata(rm); if (sen) t += ' dan Sen ' + U.kata(sen);
      return t + ' Sahaja';
    },
    siapDari(mula, n, unit) {
      if (!mula || !n) return '';
      if (unit === 'hari') return U.addDays(mula, n);
      if (unit === 'bulan') return U.addMonths(mula, n);
      return U.addDays(mula, 7 * n);
    },
    gredTeks(r) { return [r.gred, r.kategori, r.khusus].map(x => (x || '').trim()).filter(Boolean).join(' / ') || '-'; },
    fail(r, cfg) { return (cfg.formatFail || '400-5/7/1/{TAHUN}({BIL})').replace('{TAHUN}', r.tahun).replace('{BIL}', U.pad(r.bil, 3)); },
    ruj(r, cfg) { return r.ruj || ('MRSMSAS ' + U.fail(r, cfg)); },
    failSahaja(r, cfg) { return r.ruj ? r.ruj.replace(/^MRSMSAS\s*/, '') : U.fail(r, cfg); },
    noLT(r, cfg) { return 'MARA/MRSMSAS/LT : ' + U.failSahaja(r, cfg); },
  };
  const E = U.esc;

  /* =========================================================
     Pembina blok
     Kelas blok:  .b      = satu unit susun atur
                  .ikut   = jangan tinggal di hujung halaman (ikut blok seterusnya)
                  [data-pecah] = teks boleh dipecah antara halaman
     ========================================================= */
  const K = (n = 1) => '<div class="b bk"></div>'.repeat(n);                    // baris kosong
  const P = (html, cls = '') => `<p class="b ${cls}" data-pecah>${html}</p>`;         // perenggan
  const PN = (no, html, cls = '') => `<p class="b para ${cls}" data-pecah><span class="no">${no}</span>${html}</p>`; // "2.<tab>teks"
  const IT = (lbl, html, kiri, teks, cls = '') =>                                     // senarai: label @kiri, teks @teks (mm)
    `<div class="b item ${cls}" style="padding-left:${teks}mm"><span class="lbl" style="left:${kiri}mm">${lbl}</span><div class="isi" data-pecah>${html}</div></div>`;
  const BLOK = (html, cls = '') => `<div class="b ${cls}">${html}</div>`;            // blok tidak dipecah
  const F11 = (arr) => arr.map(h => h.replace('class="b ', 'class="b f11 '));   // badan 11pt (seperti asal)
  const KC = () => '<div class="b bk bk-c f11"></div>';   // baris kosong pendek (Akuan Sumpah SH asal)
  // Gambar kepala surat dibaca daripada <img id="img-..."> tersembunyi dalam HTML. JANGAN benam base64 dalam JS:
  // Apps Script menganggap '//' dalam data base64 sebagai komen dan memotong baris (logo hilang di versi live).
  const IMG = (n) => { const e = document.getElementById('img-' + n); return e ? e.getAttribute('src') : 'img/' + n + '.png'; };
  const RM = (n) => `Ringgit Malaysia : ${U.ringgitKata(n)} (RM${U.rm(n)})`;

  function kop(cfg, sh) {
    const baris = String(cfg.alamatMaktab || '').split('\n');
    return BLOK(`
      <img class="kop-jata" src="${IMG('jata')}" alt="">
      <div class="kop-txt"><b>${E(cfg.namaMaktab1)}</b><br><b>${E(baris[0] || '')}</b>${baris.slice(1).map(x => '<br>' + E(x)).join('')}</div>
      <div class="kop-kanan">
        <div class="kop-logo"><img src="${IMG('logo-mara')}" alt=""><img src="${IMG('logo-mrsm')}" alt=""></div>
        <table><tr><td>Tel</td><td>: ${E(cfg.tel)}</td></tr><tr><td>Faks</td><td>: ${E(cfg.faks)}</td></tr><tr><td colspan="2" class="laman">Laman Web : <u class="pautan">${E(cfg.web)}</u></td></tr></table>
      </div>`, 'kop') + (sh ? BLOK('SURAT SETUJU TERIMA', 'kop-judul') : '');
  }

  function blokRujukan(r, cfg, panjangTarikh) {
    return BLOK(`<table class="ruj${panjangTarikh ? '' : ' ruj-lt'}">
      <tr><td>Bil. MARA</td><td>: ${E(U.ruj(r, cfg))}</td></tr>
      <tr><td>Tarikh</td><td>: ${panjangTarikh ? U.panjang(r.tarikhSurat) : U.dmy(r.tarikhSurat)}</td></tr>
      <tr><td></td><td>&nbsp; ${E(r.hijri || '')}</td></tr></table>`, 'ruj-wrap');
  }

  function blokAlamat(r, tebal) {
    const k = r.kontraktor || {};
    const nama = E(k.nama || '[NAMA SYARIKAT]');
    return BLOK(`
      <div class="alamat-kiri">${tebal ? `<b>${nama}</b>` : nama}<br>${U.nl(k.alamat || '[Alamat syarikat]')}${k.up ? `<br>(U.P : ${E(k.up)})` : ''}</div>
      <table class="alamat-kanan"><tr><td>No. Tel.</td><td>: ${E(k.tel || '-')}</td></tr><tr><td>No. Faks.</td><td>: ${E(k.faks || '-')}</td></tr><tr><td>E-mel</td><td class="emel">:${String.fromCharCode(160)}${E(k.emel || '-').replace(/^([^@]*)@/, (m, a) => a.replace(/\./g, '.<wbr>') + '@<wbr>')}</td></tr></table>`, 'alamat');
  }

  function blokTajuk(r, label, nombor) {
    return BLOK(`<p class="just">${E(r.tajuk || '[TAJUK KERJA]')}</p><p>${label} : ${E(nombor)}</p><p>Gred / Kategori / Pengkhususan : ${E(U.gredTeks(r))}</p>`, 'tajuk-kerja ikut');
  }

  function blokTandatangan(cfg) {
    return [
      P('Sekian, terima kasih.', 'ikut'), K(1),
      BLOK((cfg.slogan || '').split('\n').map(s => `<div>${E(s)}</div>`).join(''), 'tebal ikut'), K(1),
      BLOK(`<div>Saya yang menjalankan amanah,</div><div class="bk"></div><div class="bk"></div><div class="bk"></div>
        <div><b>${E(cfg.penandatangan)}</b></div>${String(cfg.jawatanTtd || '').split('\n').map(s => `<div>${E(s)}</div>`).join('')}`, 'ttd-pengetua'),
    ];
  }

  function senaraiSK(teks) {
    const ent = String(teks || '').split(/\n\s*\n/).map(b => b.trim()).filter(Boolean);
    return ent.flatMap((b, i) => [
      `<div class="b item sk-item" style="padding-left:25mm">${i === 0 ? '<span class="lbl" style="left:0">s.k</span>' : ''}<span class="lbl" style="left:17.5mm">-</span><div class="isi">${U.nl(b)}</div></div>`,
      ...(i < ent.length - 1 ? [K(1)] : []),
    ]);
  }

  // v2.1: tajuk lampiran (cth. LAMPIRAN B) di ATAS, nombor rujukan (No. Lantikan Terus / No. Sebut Harga) di bawahnya.
  function lampHdr(noTeks, tajukLamp) {
    return `<div class="b lamp-hdr sambung"><div class="lamp-tajuk">${String(tajukLamp).toUpperCase()}</div><div class="lamp-no">${noTeks}</div></div>`;
  }

  function pengakuan(r, cfg, labelNo, noTeks, dokumen, rujBold, gayaLT) {
    const atas = gayaLT
      ? [BLOK('LAMPIRAN A', 'kanan tebal'), BLOK(`${labelNo} : ${E(noTeks)}`, 'tebal'), K(1),
         BLOK('PENGAKUAN PENERIMAAN SURAT SETUJU TERIMA DAN LAMPIRAN YANG BERKAITAN OLEH SYARIKAT', 'judul14 tengah ikut'), K(1),
         BLOK(E(r.tajuk), 'tengah tebal ikut'), K(1), BLOK(`${labelNo} : ${E(noTeks)}`, 'tengah tebal ikut'), K(1)]
      : [BLOK(E(r.tajuk), 'tengah tebal'), BLOK(`${labelNo} : ${E(noTeks)}`, 'tengah tebal'), K(1),
         BLOK('PENGAKUAN PENERIMAAN SURAT SETUJU TERIMA DAN LAMPIRAN YANG BERKAITAN OLEH SYARIKAT', 'tengah tebal ikut'), K(2)];
    const kol = (saksi) => `<div><div>………………..................................</div><table class="isian">
      <tr><td>Nama Penuh${saksi ? ' (Saksi)' : ''}</td><td>:</td></tr><tr><td>No. Kad Pengenalan</td><td>:</td></tr><tr><td>Alamat</td><td>:</td></tr>
      <tr><td colspan="2"><div class="bk"></div><div class="bk"></div><div class="bk"></div><div class="bk"></div></td></tr><tr><td>Tarikh</td><td>:</td></tr></table></div>`;
    return [...atas,
      P(`Dengan ini disahkan bahawa yang bertandatangan di bawah ini mengakui penerimaan Surat ini dan lampiran yang berkaitan yang rujukannya ialah <b>${E(rujBold)}</b> bertarikh <b>${U.dmy(r.tarikhSurat)}</b> dan bersetuju dengan terma dan syarat yang terkandung dalam Surat ini tanpa syarat yang mana salinan kepada Surat ini telah pun disimpan, dan selanjutnya disahkan bahawa tiada apa-apa terma, syarat atau stipulasi tambahan kepada yang terkandung dalam dokumen ${dokumen} dan Surat ini telah dikenakan.`, 'just'),
      K(5),
      BLOK(`<div class="dua-kol">${kol(false)}${kol(true)}</div>${K(1)}<div>Meterai atau Cop Syarikat</div>`, ''),
    ];
  }

  function lampiranB(r, labelNo, noTeks, labelLamp, rapat) {
    const hdr = lampHdr(`${labelNo} : ${E(noTeks)}`, labelLamp);
    return {
      sambung: hdr, ttd: true,
      blok: [hdr, K(1),
        BLOK('SURAT AKUAN PEMBIDA BERJAYA', 'judul14 tengah ikut'), ...(rapat ? [] : [K(1)]),
        BLOK(E(r.tajuk), 'tengah tebal ikut'), ...(rapat ? [] : [K(1)]),
        BLOK(`${labelNo} : ${E(noTeks)}`, 'tengah tebal ikut f115'), K(1),
        ...F11([P('Saya, .............................................................................. nombor K.P. ................................................. yang mewakili ......................................................................................................................... nombor pendaftaran (MOF/PKK/CIDB/ROS/ROC/ROB) ........................................... dengan ini mengisytiharkan bahawa saya atau mana-mana individu yang mewakili syarikat ini:', 'just ikut'), K(1),
        IT('i.', 'tidak akan menawarkan, menjanjikan atau memberikan apa-apa suapan kepada mana-mana orang dalam mana-mana Pusat MARA atau mana-mana orang lain, sebagai suapan untuk dipilih dalam mana-mana perolehan; dan', 12.5, 19, 'just'),
        IT('ii.', 'tidak akan melakukan atau terlibat dengan tipuan bida dalam mana-mana perolehan', 12.5, 19, 'just'), K(1),
        P('Bersama ini dilampirkan Surat Perwakilan Kuasa bagi saya mewakili syarikat seperti tercatat di atas untuk membuat pengisytiharan ini.', 'just'), K(1),
        PN('2.', 'Sekiranya saya atau mana-mana individu yang mewakili syarikat ini didapati terlibat dalam membuat pakatan harga dengan syarikat lain atau apa-apa pakatan sepanjang proses perolehan atau menawarkan, menjanjikan atau memberikan apa-apa suapan kepada mana-mana orang dalam Pusat MARA atau mana-mana orang lain sebagai dorongan untuk dipilih dalam perolehan seperti di atas, maka saya sebagai wakil syarikat bersetuju tindakan-tindakan berikut boleh diambil:', 'just ikut'), K(1),
        IT('2.1', 'Penarikan balik tawaran kontrak bagi perolehan di atas; atau', 12.5, 25),
        IT('2.2', 'Penamatan kontrak bagi perolehan di atas; dan', 12.5, 25),
        IT('2.3', 'Lain-lain tindakan undang-undang/tatatertib mengikut undang-undang/peraturan perolehan Kerajaan / MARA yang berkuat kuasa.', 12.5, 25, 'just'), K(1),
        P('3. Saya sesungguhnya faham bahawa:', 'ikut'), K(1),
        IT('3.1', 'saya atau mana-mana orang yang berkaitan dengan syarikat boleh didakwa bagi kesalahan** di bawah Akta Suruhanjaya Pencegahan Rasuah Malaysia 2009 [Akta 694] dan Kanun Keseksaan [Akta 574] serta boleh dihukum di bawah undang-undang masing-masing atas kegagalan saya atau mana-mana orang yang mewakili syarikat ini untuk mematuhi perkara (i) dalam surat akuan ini; atau', 12.5, 25, 'just'), K(1),
        IT('3.2', 'tindakan boleh dikenakan ke atas syarikat di bawah Akta Persaingan 2010 [Akta 712] atas kegagalan saya atau mana-mana orang yang mewakili syarikat ini untuk mematuhi perkara (ii). Sekiranya syarikat didapati melanggar peruntukan seksyen 4(2)(d) Akta 712, syarikat boleh didenda tidak melebihi sepuluh peratus (10%) daripada pusing ganti (turn over) seluruh dunia sepanjang tempoh suatu pelanggaran itu berlaku.', 12.7, 24.2, 'just'), K(1),
        PN('4.', 'Sekiranya terdapat mana-mana orang cuba memperolehi atau meminta apa-apa suapan daripada saya atau mana-mana orang yang berkaitan dengan syarikat ini sebagai dorongan untuk dipilih dalam perolehan seperti di atas, maka saya berjanji akan dengan segera melaporkan perbuatan tersebut kepada pejabat Suruhanjaya Pencegahan Rasuah Malaysia (SPRM) atau balai polis yang berhampiran. Saya sedar bahawa kegagalan saya berbuat demikian adalah merupakan suatu kesalahan di bawah seksyen 25 (1) Akta Suruhanjaya Pencegahan Rasuah Malaysia 2009 [<i>Akta 694</i>] dan boleh dihukum di bawah seksyen 25 (2) akta yang sama, apabila disabitkan boleh didenda tidak melebihi RM100,000 atau penjara selama tempoh tidak melebihi sepuluh tahun atau kedua-duanya.', 'just'), K(1),
        PN('5.', 'Saya sesungguhnya faham bahawa syarikat melakukan kesalahan jika seseorang yang bersekutu dengan syarikat*** memberikan, menjanjikan atau menawarkan suapan untuk memperoleh atau mengekalkan perniagaan atau faedah dalam menjalankan perniagaan di bawah seksyen 17A Akta Suruhanjaya Pencegahan Rasuah Malaysia 2009 [<i>Akta 694</i>], apabila disabitkan kesalahan boleh didenda tidak kurang daripada sepuluh kali ganda jumlah atau nilai suapan, atau RM1 juta, atau dipenjarakan selama tempoh tidak melebihi dua puluh tahun atau kedua-duanya.', 'just'), K(1),
        BLOK(`<div>Yang Benar,</div><div class="bk"></div><div class="bk"></div>
          <table class="isian ybenar">${['Tandatangan', 'Nama', 'No. KP', 'Tarikh', 'Cop Syarikat'].map(x => `<tr><td>${x}</td><td>:</td><td>.........................................................................</td></tr>`).join('')}</table>`),
        K(1),
        BLOK('Catatan:', 'catatan9 ikut'), ...[
          '**termasuk kesalahan ditetapkan dalam Jadual (Perenggan 3 (a), takrif "kesalahan ditetapkan") Akta Suruhanjaya Pencegahan Rasuah Malaysia 2009 [Akta 694] yang boleh dihukum di bawah Kanun Keseksaan [Akta 574].',
          '***seseorang yang bersekutu dengan syarikat merujuk kepada seksyen 17A (6) Akta Suruhanjaya Pencegahan Rasuah Malaysia 2009 [Akta 694], iaitu seseorang itu bersekutu dengan organisasi komersial jika dia seorang pengarah, pekongsi atau pekerja organisasi komersial itu atau dia ialah orang yang melaksanakan perkhidmatan untuk atau bagi pihak organisasi komersial itu.',
          'Surat Akuan ini hendaklah dikemukakan bersama surat perwakilan kuasa.',
          'Takrifan perusahaan di bawah Akta 712 merangkumi syarikat yang terlibat dengan perolehan Kerajaan / MARA.'].map((t, i) => BLOK(`<div class="cat-item"><span>(${['i', 'ii', 'iii', 'iv'][i]})</span><span>${t}</span></div>`, 'catatan9'))]),
      ],
    };
  }

  /* ---------- LANTIKAN TERUS (≤ RM50K) ---------- */
  function seksyenLT(r, cfg) {
    const noLT = U.noLT(r, cfg);
    const fail = U.failSahaja(r, cfg);
    const tempoh = `${r.tempoh || '…'} ${r.tempohUnit || 'minggu'}`;
    const surat = {
      ttd: true, rujAtas: true,
      blok: [
        kop(cfg, false), K(1), blokRujukan(r, cfg, false), K(1), blokAlamat(r, true), K(1),
        P('Tuan,', 'ikut'), K(1),
        blokTajuk(r, 'No. Lantikan Terus (Kerja)', noLT), K(1),
        P(`Tuan adalah dengan ini diarahkan untuk melaksanakan kerja-kerja di atas dengan nilai tawaran tuan iaitu <b>${RM(r.nilai)}</b> dengan syarat-syarat berikut:`, 'just ikut'), K(1),
        IT('i.', 'Kontraktor tidak dibenarkan tanpa kebenaran bertulis daripada Pegawai Mengawal Pusat MARA (PMP) menyerahhak atau menyewakan mana-mana bahagian Kerja.', 12.5, 25, 'just'),
        IT('ii.', `Kerja ini hendaklah dimulakan pada <b>${U.dmy(r.mula)}</b> dan disiapkan dalam tempoh <b>${E(tempoh)}.</b> Tarikh siap bagi kerja ini adalah pada <b>${U.dmy(r.siap)}.</b>`, 12.5, 25, 'just'),
        IT('iii.', 'Pelantikan kontraktor adalah terbatal dengan sendirinya jika kontraktor gagal memulakan kerja dalam tempoh <b>7 hari</b> selepas tarikh memulakan kerja.', 12.5, 25, 'just'),
        IT('iv.', `<b>Tempoh Tanggungan Kecacatan (DLP)</b> bagi kerja ini adalah <b>${r.dlp} bulan</b> selepas dari tarikh penyiapan kerja ini. Kontraktor adalah bertanggungjawab membaiki kerja-kerja cacat dalam tempoh tersebut dengan menggunakan peruntukan sendiri. Kegagalan kontraktor untuk membaiki kerja-kerja cacat ini akan dilaporkan melalui surat ketidakpatuhan kepada Lembaga Pembangunan Industri Pembinaan (CIDB) bagi tujuan tindakan tatatertib.`, 12.5, 25, 'just'),
        K(1),
        PN('2.', 'Sebagai syarat memulakan kerja di tapak, tuan dikehendaki memajukan kepada pejabat ini perkara-perkara berikut dalam tempoh <b>7 hari</b> sebelum tarikh memulakan kerja:', 'just ikut'), K(1),
        IT('i.', 'Pengakuan Penerimaan Surat Setuju Terima Dan Lampiran Yang Berkaitan Oleh Syarikat yang telah lengkap diisi. <b>(Lampiran A)</b>', 12.5, 25, 'just'), K(1),
        IT('ii.', 'Surat Akuan Kontraktor Berjaya yang telah lengkap diisi. <b>(Lampiran B)</b>', 12.5, 25, 'just'), K(1),
        IT('iii.', `Suatu Nota Liputan (Cover Note) dan Polisi <b>Insurans Kerja</b> yang berjumlah <b>${RM(r.insKerja)}</b> dengan tempoh perlindungan dari <b>${U.dmy(r.mula)}</b> hingga <b>${U.dmy(r.insKerjaHingga)}</b> (tempoh kerja hingga sebulan dari tarikh siap kerja)`, 12.5, 25, 'just'), K(1),
        IT('iv.', `Suatu Nota Liputan (Cover Note) dan Polisi <b>Insurans Tanggungan Awam</b> yang berjumlah <b>${RM(r.insAwam)}</b> dengan tempoh perlindungan dari <b>${U.dmy(r.mula)}</b> hingga <b>${U.dmy(r.insAwamHingga)}</b> (Tempoh Kerja + ${r.dlp} bulan Tempoh Tanggungan Kecacatan)`, 12.5, 25, 'just'), K(1),
        IT('v.', 'nombor Kod Majikan di bawah <b>Skim PERKESO</b>.', 12.5, 25), K(1),
        P('Tiada kerja-kerja boleh dimulakan di tapak jika tuan gagal mengemukakan semua perkara di atas.', 'just inden'), K(1),
        PN('3.', 'Dokumen-dokumen berikut hendaklah disifatkan menjadi dan dibaca dan ditaksirkan sebagai sebahagian daripada Perjanjian Perolehan Secara Lantikan Terus ini:', 'just ikut'), K(1),
        IT('a.', 'Surat Setuju Terima (SST)', 7.5, 12.5),
        IT('b.', 'Pengakuan Penerimaan Surat Setuju Terima Dan Lampiran Yang Berkaitan Oleh Syarikat <b>(Lampiran A)</b>', 7.5, 12.5, 'just'),
        IT('c.', 'Surat Akuan Kontraktor Berjaya <b>(Lampiran B)</b>', 7.5, 12.5),
        IT('d.', 'Ringkasan Harga Kerja / Senarai Kuantiti (BQ)', 7.5, 12.5),
        IT('e.', 'Lukisan Kerja (Jika ada)', 7.5, 12.5),
        IT('f.', 'Laporan Penyiapan Kerja <b>(Lampiran C)</b>', 7.5, 12.5),
        K(1),
        PN('4.', 'Surat ini dihantar kepada syarikat tuan dalam <b>tiga (3) salinan</b>. Sila kembalikan ke pejabat ini salinan asal dan kedua berserta lampiran yang berkaitan yang telah ditandatangani dengan sempurna oleh syarikat tuan dan saksi syarikat tuan tidak melebihi <b>Tujuh (7)</b> hari dari tarikh Surat ini diterima untuk tindakan kami selanjutnya. Apa-apa kegagalan dalam mematuhi kehendak di dalam surat ini dalam tempoh masa yang ditetapkan boleh mengakibatkan Surat ini terbatal dan MARA tidaklah dengan apa-apa jua bertanggungan terhadap syarikat tuan.', 'just ikut'), K(1),
        ...blokTandatangan(cfg), K(2),
        ...senaraiSK(cfg.skLT),
      ],
    };
    const lampA = { ttd: true, blok: pengakuan(r, cfg, 'No. Lantikan Terus (Kerja)', noLT, 'tawaran', fail, true) };
    const lampB = lampiranB(r, 'No. Lantikan Terus (Kerja)', noLT, 'LAMPIRAN B');
    const kotak = '<div class="foto"><div></div><div></div></div>';
    const blokTtdC = (t) => `<div><div>${t} :</div><div class="bk"></div><table class="isian c10">
      <tr><td>Tandatangan</td><td>: ........................................</td></tr><tr><td>Nama</td><td>: ........................................</td></tr>
      <tr><td>Jawatan</td><td>: ........................................</td></tr><tr><td></td><td>&nbsp; ........................................</td></tr>
      <tr><td colspan="2"><div class="bk"></div></td></tr><tr><td>Tarikh</td><td>: ........................................</td></tr></table></div>`;
    const lampC = {
      ttd: false,
      blok: [
        BLOK('LAMPIRAN C', 'kanan tebal'), BLOK('LAPORAN PENYIAPAN KERJA', 'judul14 tengah jarak-c'),
        BLOK(`<table class="jadual-c">
          <tr><td>Tajuk Kerja</td><td>:</td><td class="nilai">${E(r.tajuk)}</td></tr>
          <tr><td>No. Lantikan Terus (Kerja)</td><td>:</td><td class="nilai">${E(noLT.replace(/^MARA\/MRSMSAS\/LT :\s*/, 'MARA/MRSMSAS/LT : '))}</td></tr>
          <tr><td>Tarikh Mula Kerja</td><td>:</td><td class="nilai">${U.dmy(r.mula)}</td></tr>
          <tr><td>Tarikh Siap Kerja</td><td>:</td><td class="nilai"></td></tr>
          <tr><td>Kos Kerja</td><td>:</td><td class="nilai">${U.rm(r.nilai)}</td></tr></table>`),
        K(1),
        ...['SEBELUM', 'SEMASA', 'SELEPAS'].map((w, i) => BLOK(`<div class="tebal">(${['i', 'ii', 'iii'][i]}) Gambar ${w} kerja dilaksanakan (Tarikh : ...................................) :</div>${kotak}`, 'gambar')),
        K(1),
        BLOK(`<div class="grid-c">${blokTtdC('Disediakan oleh')}<div><div>Cop Kontraktor :</div><div class="kotak-cop"></div></div>${blokTtdC('Disemak oleh')}${blokTtdC('Disahkan oleh')}</div>`, 'c10 ikut'),
        BLOK(`<div><b>Nota :</b></div><div>– Gambar berwarna, jelas dan saiz yang bersesuaian</div><div>– Disediakan oleh : Prinsipal Syarikat Kontraktor</div><div>– Disemak oleh : Pegawai Teknikal Skim J Gred 17 ke atas</div><div>– Disahkan oleh : Pegawai Mengawal Pusat (PMP)</div>`, 'nota8 nota-c'),
      ],
    };
    return [surat, lampA, lampB, lampC];
  }

  /* ---------- SEBUT HARGA (RM50K – RM200K) ---------- */
  function seksyenSH(r, cfg) {
    const noSH = r.noSH || 'MARA/MRSMSAS/SH : ……';
    const ruj = U.ruj(r, cfg);
    const tempoh = `${r.tempoh || '…'} ${r.tempohUnit || 'minggu'}`;
    const c = r.sh || {};
    const v = (x) => x ? E(x) : '-';
    const d = (x) => x ? U.dmy(x) : '-';
    const al = (h, t, cls = 'just') => IT(`(${h})`, t, 12.5, 25, cls);
    const potong = c.jadualKadar ? '' : ' class="potong"';
    const surat = {
      ttd: true, rujAtas: true,
      blok: [
        kop(cfg, true), K(1), blokRujukan(r, cfg, true), K(1), blokAlamat(r, true), K(1),
        P('Tuan,', 'ikut'), K(1),
        blokTajuk(r, 'No. Sebut Harga', noSH), K(1),
        P(`Dengan ini dimaklumkan bahawa Majlis Amanah Rakyat (MARA) telah bersetuju menerima tawaran sebut harga tuan dengan harga sebanyak <b>${RM(r.nilai)}</b> yang merupakan harga kontrak bagi tempoh penyiapan kerja selama <b>${E(tempoh)}</b> tertakluk kepada dokumen sebut harga menjadi sebahagian daripada perolehan ini dan Surat Setuju Terima ini berserta dengan <b><i>Lampiran A</i></b> kepada Surat Setuju Terima iaitu maklumat terperinci kontrak. (selepas ini disebut sebagai “Surat ini”).`, 'just'), K(1),
        PN('2.', 'Dengan pengakuan penerimaan Surat ini berserta lampiran berkaitan, suatu kontrak yang mengikat terbentuk di antara MARA dengan syarikat tuan.', 'just'), K(1),
        PN('3.', 'Harga Tawaran Sebut Harga ini adalah tidak termasuk cukai jualan selaras dengan pengecualian yang diberikan di bawah Perintah Cukai Jualan (Orang Yang Dikecualikan Daripada Pembayaran Cukai) 2018 yang dengannya Sijil Di Bawah Perintah Cukai Jualan (Orang Yang Dikecualikan Daripada Pembayaran Cukai) 2018 akan dikeluarkan sebelum sebarang pembayaran dibuat.', 'just'), K(1),
        PN('4.', `Pelarasan harga dan kadar harga dalam *<span${potong}>Jadual Kadar Harga dan/atau</span> Ringkasan Sebut Harga atau Senarai Kuantiti, mengikut yang mana berkenaan setelah diteliti dan diselaraskan oleh MARA tentang kemunasabahannya, yang mana akan menjadi sebahagian daripada terma-terma kontrak. Walau bagaimanapun, Jumlah Harga Tawaran Sebut Harga seperti di atas adalah kekal tidak berubah.`, 'just'), K(1),
        PN('5.', `Tarikh milik tapak seperti yang disebutkan dalam Syarat-syarat Sebut Harga ialah pada <b>${U.dmy(r.mula)}</b>. Walau bagaimanapun, tuan adalah diingatkan bahawa tiada kerja boleh dibuat <b>melainkan</b> jika tuan telah mengemukakan kepada MARA dokumen-dokumen berikut:`, 'just ikut'), K(1),
        IT('*(a)', `suatu polisi Insurans Tanggungan Awam (iaitu insurans terhadap bencana kepada orang-orang dan kerosakan kepada harta) nilai insurans tidak kurang daripada <b>${RM(r.insAwam)}</b>;<div class="nota7">Nota : Nilai Insurans Tanggungan Awam bagi Sebut Harga bernilai RM50,000–RM100,000 = RM25,000; Sebut Harga bernilai RM100,000–RM200,000 = RM50,000</div>`, 12.5, 25, 'just'), K(1),
        IT('*(b)', `suatu polisi Insurans Kerja yang berjumlah: <b>${RM(r.insKerja)}</b>;`, 12.5, 25, 'just'), K(1),
        IT('*(c)', 'nombor Kod Majikan di bawah <b>Skim PERKESO</b>.', 12.5, 25), K(1),
        P('mengikut ketetapan seperti di <b><i>Lampiran A</i></b>. Walau bagaimanapun, bagi memulakan kerja-kerja dan bukan maksud lain, tuan boleh menyerahkan Nota-nota Liputan bagi maksud polisi-polisi insurans tersebut dan resit-resit premium yang telah dibayar itu kepada Pegawai Mengawal Pusat MARA (PMP). Tuan dikehendaki menyerahkan Polisi-polisi Insurans yang berkenaan (jika belum diserahkan) menurut perenggan ini, dalam tempoh tidak lewat 30 hari daripada tarikh penyerahan Nota-nota Liputan. Apa-apa kegagalan dalam mematuhi kehendak di perenggan ini dalam tempoh masa yang ditetapkan, boleh mengakibatkan Surat ini terbatal dan MARA tidaklah dengan apa-apa cara jua bertanggungan terhadap tuan <b>melainkan jika</b> penepian bertulis diberikan oleh orang yang diberi kuasa, bagi kerja yang perlu dibuat dengan segera atau serta-merta apabila kelewatan itu akan memudarat dan menjejaskan perkhidmatan dan kepentingan awam.', 'just'), K(1),
        PN('6.', 'Setelah arahan dikeluarkan oleh MARA, tuan dikehendaki melaksanakan kerja dalam tempoh yang ditetapkan dan kualiti kerja tersebut hendaklah memuaskan hati serta memenuhi kehendak MARA. Sekiranya tuan gagal melaksanakan kerja dalam tempoh yang ditetapkan, MARA berhak membatalkan arahan yang dikeluarkan.', 'just'), K(1),
        PN('7.', 'Syarikat tuan juga adalah diingatkan bahawa MARA berhak untuk membatalkan Surat ini sekiranya:', 'ikut'), K(1),
        ...[
          ['a', 'syarikat tuan gagal mematuhi mana-mana terma di perenggan 5 dalam tempoh masa yang ditetapkan;'],
          ['b', 'syarikat tuan gagal mematuhi mana-mana terma yang dinyatakan dalam Surat Akuan Pembida Berjaya;'],
          ['c', 'syarikat tuan gagal memulakan kerja dalam tempoh dua (2) minggu dari tarikh milik tapak;'],
          ['d', 'syarikat tuan telah membuat salah nyataan (misrepresentation) atau mengemukakan maklumat palsu semasa berurusan dengan MARA bagi perolehan ini atau melakukan apa-apa perbuatan lain, seperti memalsukan maklumat dalam Sijil Akuan Pendaftaran Syarikat, mengemukakan bon pelaksanaan atau dokumen lain yang palsu atau yang telah diubah suai;'],
          ['e', 'syarikat tuan membenarkan Sijil Akuan Pendaftaran Syarikat disalahgunakan oleh individu/syarikat lain;'],
          ['f', 'syarikat tuan terlibat dalam membuat pakatan harga dengan syarikat-syarikat lain atau apa-apa pakatan sepanjang proses sebut harga sehingga surat ini ditandatangani;'],
          ['g', 'syarikat tuan telah memberikan subkontrak sama ada sepenuhnya atau sebahagiannya perkhidmatan tanpa kelulusan MARA terlebih dahulu. Sekiranya MARA meluluskan permohonan syarikat tuan untuk memberikan subkontrak sebahagian kerja atau keseluruhan kerja, kelulusan tersebut adalah tertakluk kepada syarikat tuan mengikat perjanjian hak (Deed Of Assignment) dengan Subkontraktor terlebih dahulu;'],
          ['h', 'syarikat gagal menyempurnakan kerja dalam tempoh yang ditetapkan seperti di Lampiran A;'],
          ['i', 'syarikat tuan gagal mematuhi mana-mana terma/arahan di dalam dokumen sebut harga;'],
          ['j', 'syarikat tuan/ pemilik/ rakan kongsi/ pengarah telah disabitkan atas kesalahan jenayah di dalam atau luar Malaysia;'],
          ['k', 'syarikat tuan digulungkan;'],
          ['l', 'syarikat tuan membekal barang-barang binaan yang tidak tulen, bukan baharu atau yang terpakai;'],
          ['m', 'kontraktor gagal/mungkir dalam melaksanakan tanggungjawabnya sepertimana ditetapkan dalam Syarat-syarat Sebut Harga; atau'],
          ['n', 'syarikat tuan tidak mendapat kelulusan daripada MARA terlebih dahulu bagi apa-apa penjualan atau pemindahan ekuiti sepanjang tempoh kontrak ini berkuat kuasa; atau'],
          ['o', 'terdapat perkara yang melibatkan kepentingan awam atau keselamatan dan kepentingan negara.'],
        ].map(([h, t]) => al(h, t)),
        K(1),
        PN('8.', 'Sekiranya Surat ini dibatalkan atas alasan seperti yang ditetapkan di perenggan 7, MARA tidak akan bertanggungan terhadap apa-apa kerugian syarikat tuan termasuk kerugian masa hadapan.', 'just'), K(1),
        PN('9.', 'Bersama-sama Surat ini disertakan Surat Akuan Pembida Berjaya dan Surat Akuan Sumpah Syarikat seperti di <b>Lampiran B</b> dan <b>Lampiran C</b> untuk ditandatangani oleh syarikat tuan dan dikembalikan bersama-sama dengan Surat ini.', 'just'), K(1),
        PN('10.', 'Syarikat tuan juga adalah dikehendaki untuk mengemukakan dokumen berikut bersama-sama dengan Surat ini yang telah ditandatangan balas oleh tuan, untuk kelulusan Pegawai Mengawal Pusat MARA (PMP) sebelum memulakan kerja di tapak bina:', 'just ikut'), K(1),
        al('a', 'Senarai nama subkontraktor berserta pengalamannya dengan menyatakan bahagian kerja yang terlibat; dan'),
        al('b', 'Program Kerja bagi pelaksanaan projek ini.'), K(1),
        PN('11.', `Berdasarkan kepada Tempoh Siap Kerja yang ditawarkan oleh tuan selama <b>${E(tempoh)}</b>, Tarikh Siap untuk seluruh kerja-kerja di bawah kontrak ini ialah pada <b>${U.dmy(r.siap)}</b>.`, 'just'), K(1),
        PN('12.', 'Surat ini dihantar kepada syarikat tuan dalam <b>tiga (3) salinan</b>. Sila kembalikan ke pejabat ini salinan asal dan kedua berserta lampiran yang berkaitan yang telah ditandatangani dengan sempurna oleh syarikat tuan dan saksi syarikat tuan tidak melebihi <b>Tujuh (7)</b> hari dari tarikh Surat ini diterima untuk tindakan kami selanjutnya. Apa-apa kegagalan dalam mematuhi kehendak di perenggan ini dalam tempoh masa yang ditetapkan boleh mengakibatkan Surat ini terbatal dan MARA tidaklah dengan apa-apa jua bertanggungan terhadap syarikat tuan.', 'just ikut'), K(1),
        ...blokTandatangan(cfg),
      ],
    };
    const pengakuanSH = { ttd: true, blok: [...pengakuan(r, cfg, 'No. Sebut Harga', noSH, 'sebut harga', ruj, false), K(1), P('*potong mana yang tidak berkenaan')] };

    const hdrA = lampHdr(`No. Sebut Harga : ${E(ruj)}`, 'Lampiran A');
    const sambungA = hdrA + K(1) + BLOK('BUTIRAN KONTRAK', 'tengah tebal sambung') + K(1);
    const seksyen = (no, tajuk, baris, nota) => BLOK(`
      <div class="sek-tajuk"><span>${no}</span><span>${tajuk}</span></div><div class="bk"></div>
      <table class="butiran">${baris.map(([n, l, x]) => `<tr><td>${n}</td><td>${l}</td><td>:</td><td>${x}</td></tr>`).join('')}</table>
      ${nota ? `<div class="nota-g">${nota}</div>` : ''}`, 'seksyen');
    const NOTA_G = '<u><b>*Nota :</b></u> Gred/Kategori/Pengkhususan yang didaftarkan oleh kontraktor berkaitan untuk sebut harga ini sahaja';
    const tiada = '…………………………………………………';
    const lampA = {
      ttd: true, sambung: sambungA,
      blok: [hdrA, K(1), BLOK('BUTIRAN KONTRAK', 'tengah tebal'), K(1),
        seksyen('1.0', 'Pendaftaran Syarikat Dengan Suruhanjaya Syarikat Malaysia (SSM) Atau Pendaftaran Koperasi Dengan Suruhanjaya Koperasi Malaysia (SKM) (jika berkaitan)', [['1.1', 'No. Pendaftaran', v(c.ssmNo)], ['1.2', 'Tempoh Sah Laku', d(c.ssmHingga)]]), K(1),
        seksyen('2.0', 'Pendaftaran dengan Lembaga Pembangunan Industri Pembinaan Malaysia (CIDB) Di Bawah Perakuan Pendaftaran Kontraktor', [['2.1', 'No. Pendaftaran', v(c.ppkNo)], ['2.2', 'Tempoh Sah Laku', d(c.ppkHingga)], ['2.3', '*Gred', v(r.gred)], ['2.4', '*Kategori', v(r.kategori)], ['2.5', '*Pengkhususan', v(r.khusus)]], NOTA_G), K(1),
        seksyen('3.0', 'Pendaftaran dengan Lembaga Pembangunan Industri Pembinaan Malaysia (CIDB) Di Bawah Sijil Perolehan Kerja Kerajaan (jika berdaftar)', [['3.1', 'No. Pendaftaran', v(c.spkkNo)], ['3.2', 'Tempoh Sah Laku', d(c.spkkHingga)], ['3.3', '*Gred', v(r.gred)], ['3.4', '*Kategori', v(r.kategori)], ['3.5', '*Pengkhususan', v(r.khusus)]], NOTA_G), K(1),
        seksyen('4.0', 'Pendaftaran dengan Pusat Khidmat Kontraktor (PKK) (Sijil Bumiputera) (jika berdaftar)', [['4.1', 'No. Pendaftaran', v(c.pkkNo)], ['4.2', 'Tempoh Sah Laku', d(c.pkkHingga)], ['4.3', 'Gred Kontraktor', v(c.pkkGred)]]), K(1),
        seksyen('5.0', 'Pendaftaran dengan Pusat Pendaftaran Kontraktor Kerja, Bekalan Perkhidmatan NEGERI SABAH (PUKONSA) (jika berdaftar)', [['5.1', 'No. Pendaftaran', tiada], ['5.2', 'Tempoh Sah Laku', tiada], ['5.3', '*Gred Kontraktor', tiada], ['5.4', '*Kepala', tiada], ['5.5', '*Sub Kepala', tiada]], '<u><b>*Nota :</b></u> Gred Kontraktor/Kepala/Sub Kepala yang didaftarkan oleh kontraktor berkaitan untuk sebut harga ini sahaja'), K(1),
        seksyen('6.0', 'Pendaftaran dengan Unit Pendaftaran Kontraktor dan Juruperunding, Pejabat Setiausaha Kewangan NEGERI SARAWAK (UPKJ) (jika berdaftar)', [['6.1', 'No. Pendaftaran', tiada], ['6.2', 'Tempoh Sah Laku', tiada], ['6.3', '*Gred Kontraktor', tiada], ['6.4', '*Kod Bidang', tiada]], '<u><b>*Nota :</b></u> Gred Kontraktor/Kod Bidang yang didaftarkan oleh kontraktor berkaitan untuk sebut harga ini sahaja'), K(1),
        seksyen('7.0', 'Harga dan Tempoh Kontrak', [['7.1', 'Harga Sebut Harga', `<b>RM${U.rm(r.nilai)}</b><br>(butiran harga seperti di Rumusan Sebut Harga)`], ['7.2', 'Harga Kontrak', `<b>RM${U.rm(r.nilai)}</b>`], ['7.3', 'Tempoh Kontrak', E(tempoh)], ['7.4', 'Tarikh Milik Tapak', U.dmy(r.mula)], ['7.5', 'Tarikh Siap Kerja', U.dmy(r.siap)]]), K(1),
        seksyen('8.0', 'Polisi Insurans Kerja', [['8.1', 'Nilai Polisi', `<b>RM${U.rm(r.insKerja)}</b><br>(100% harga kontrak)`], ['8.2', 'Tempoh Perlindungan', `Dari <b>${U.dmy(r.mula)}</b> hingga <b>${U.dmy(r.insKerjaHingga)}</b> meliputi tempoh kontrak (${E(tempoh)}) + 1 bulan`]]), K(1),
        seksyen('9.0', 'Polisi Insurans Tanggungan Awam', [['9.1', 'Nilai Polisi', `<b>RM${U.rm(r.insAwam)}</b>`], ['9.2', 'Tempoh Perlindungan', `Dari <b>${U.dmy(r.mula)}</b> hingga <b>${U.dmy(r.insAwamHingga)}</b> meliputi tempoh kontrak (${E(tempoh)}), tempoh tanggungan kecacatan (${r.dlp} bulan) + 14 hari + 3 bulan<div class="nota7"><b>Nota :</b> Bagi kerja-kerja mekanikal &amp; elektrikal tempoh tanggungan kecacatan adalah selama <b>12</b> bulan.<br>**Nilai Insurans Tanggungan Awam bagi: Sebut Harga bernilai RM50,000–RM100,000 = RM25,000; Sebut Harga bernilai RM100,000–RM200,000 = RM50,000</div>`]]),
        BLOK('<div><u><b><i>NOTA :</i></b></u></div><div class="just"><i>Kontraktor juga boleh memajukan insurans ’Contractor’s All Risks’ (CAR) yang menggabungkan Insurans Kerja dan Insurans Tanggungan Awam dengan mengikut ketetapan nilai polisi dan tempoh perlindungan di perkara 8.0 dan 9.0</i></div>', 'nota-car'), K(1),
        seksyen('10.0', 'No. Kod Majikan PERKESO', [['10.1', 'No. Kod Majikan PERKESO', '………………………………………………………………………<div class="nota7"><b>Nota :</b> Diisi oleh Kontraktor</div>']]),
      ],
    };
    const salinan = {
      ttd: true, sambung: hdrA,
      blok: [hdrA, K(1), P('Salinan Kepada :'), K(1),
        ...String(cfg.skSH || '').split(/\n\s*\n/).map(b => b.trim()).filter(Boolean).flatMap((b, i, a) => [BLOK(U.nl(b)), ...(i < a.length - 1 ? [K(1)] : [])])],
    };
    const lampB = lampiranB(r, 'No. Sebut Harga', ruj, 'Lampiran B', true);
    const hdrC = lampHdr(`No. Sebut Harga : ${E(ruj)}`, 'Lampiran C');
    const lampC = {
      ttd: true, sambung: hdrC,
      blok: [hdrC, KC(), BLOK('SURAT AKUAN SUMPAH SYARIKAT', 'judul14 tengah ikut'), KC(),
        ...F11([P('Saya,...........................................................................nombor kad pengenalan ............................................... yang mewakili .........................................................................................................................nombor pendaftaran (*MOF/CIDB/SSM) ........................................... dengan sesungguhnya dan sebenarnya mengaku bahawa:', 'just ikut'), KC(),
        IT('(a)', 'syarikat <b>TIDAK</b> membuat salah nyataan <i>(misrepresentation)</i> atau mengemukakan maklumat palsu semasa berurusan dengan MARA bagi perolehan ini atau melakukan apa-apa perbuatan lain, seperti memalsukan maklumat dalam Sijil Akuan Pendaftaran Syarikat, mengemukakan bon pelaksanaan atau dokumen lain yang palsu atau yang telah diubah suai;', 0, 12.5, 'just'), KC(),
        IT('(b)', 'syarikat <b>TIDAK</b> membenarkan Sijil Akuan Pendaftaran Syarikat disalahgunakan oleh individu/syarikat lain;', 0, 12.5, 'just'), KC(),
        IT('(c)', 'syarikat <b>TIDAK</b> terlibat dalam membuat pakatan harga dengan syarikat-syarikat lain atau apa-apa pakatan sepanjang proses *sebut harga/tender sehingga dokumen kontrak ditandatangani;', 0, 12.5, 'just'), KC(),
        IT('(d)', 'syarikat/ pemilik/ rakan kongsi/ pengarah <b>TIDAK</b> disabitkan atas kesalahan jenayah di dalam atau luar Malaysia; dan', 0, 12.5, 'just'), KC(),
        IT('(e)', 'syarikat <b>TIDAK</b> digulungkan.', 0, 12.5), KC(),
        P('Sekiranya pada bila-bila masa, dibuktikan bahawa pengisytiharan perenggan di atas adalah tidak benar, MARA berhak menarik balik tawaran kontrak atau menamatkan perkhidmatan syarikat bagi projek ini.', 'just'), KC(),
        P('Dan saya membuat Surat Akuan Bersumpah ini dengan kepercayaan bahawa apa-apa yang tersebut di dalamnya adalah benar serta menurut Akta Akuan Berkanun 1960.', 'just'), KC(),
        BLOK(`<table class="sumpah rapat">
          <tr><td>Diperbuat dan dengan</td><td>)</td><td></td></tr><tr><td>sebenar-benarnya diakui oleh</td><td>)</td><td></td></tr>
          <tr><td></td><td>)</td><td>Tandatangan………………………………….</td></tr><tr><td>………………………………………………...........</td><td>)</td><td></td></tr>
          <tr><td>di……………………………………………...........</td><td>)</td><td></td></tr><tr><td>pada …………………………………………........</td><td>)</td><td></td></tr></table>
          <div class="bk"></div><div class="tengah">Di hadapan saya,</div><div class="bk"></div>
          <div class="tengah">………………………………………………………………</div><div class="tengah">Pesuruhjaya Sumpah</div>`)]),
        BLOK('<div>Catatan:</div><div class="cat-item"><span>i.</span><span>*Potong mana yang tidak berkenaan.</span></div><div class="cat-item"><span>ii.</span><span>Surat akuan ini hendaklah ditandatangani oleh hanya penama di sijil pendaftaran MOF/CIDB.</span></div>', 'catatan10'),
      ],
    };
    return [surat, pengakuanSH, lampA, salinan, lampB, lampC];
  }

  /* =========================================================
     PENOMBORAN HALAMAN AUTOMATIK
     ========================================================= */
  const TTD = '<div class="ttd1"><span>Tandatangan &amp; Cop (MARA)</span>: ……………….</div><div class="ttd2"><span>Tandatangan &amp; Cop (Syarikat)</span>: ……………….</div>';

  // token = tag | perkataan + ruang. Ruang tidak-pecah (U+00A0, frasa diikat) BUKAN sempadan token.
  function tokenHTML(html) { return html.match(/<[^>]+>|[^<\t\n\r ]+[\t\n\r ]*|[\t\n\r ]+/g) || []; }

  /* ---------- Ikat frasa: perkataan yang mesti kekal sebaris (tidak dipecah ke baris baharu) ----------
     Ruang dalam frasa ditukar kepada ruang tidak-pecah (U+00A0) pada teks sahaja (bukan dalam tag HTML). */
  const NBSP = String.fromCharCode(160);
  const BULAN_RE = BULAN.concat(BULAN_H).join('|');
  const IKAT_CORAK = [
    /\b\d{5}[ \t]+[A-Za-z][\w'.-]*(?:[ \t]+(?!dan\b|di\b)[A-Za-z][\w'.-]*){0,2}/g,       // poskod + bandar: "52200 Kepong", "31050 Sungai Siput"
    new RegExp('\\b\\d{1,2}[ \\t]+(?:' + BULAN_RE + ')[ \\t]+\\d{4}H?\\b', 'gi'),             // "28 Oktober 2026", "15 Jamadilawal 1448H"
    /\b\d+(?:[.,]\d+)?[ \t]+(?:hari|minggu|bulan|tahun|peratus|%)(?![\w-])/gi,              // "7 hari", "2 bulan"
    /\b(?:No|Bil|Tel|Faks|Lot|Jln|Kg|Tkt|Sek)\.[ \t]+\S+/g,                                 // "No. Tel.", "Bil. MARA", "Lot 12"
    /\bRM[ \t]+\d[\d,.]*/g,                                                                 // "RM 4,028.00"
  ];
  const ikatTeks = (t, frasa) => {
    const sambung = (m) => m.replace(/[ \t\r\n]+/g, NBSP);
    IKAT_CORAK.forEach(re => { t = t.replace(re, sambung); });
    frasa.forEach(re => { t = t.replace(re, sambung); });
    return t;
  };
  function penyusunFrasa(cfg) {
    const senarai = String((cfg && cfg.frasaIkat) || '').split('\n').map(s => s.trim()).filter(s => /\s/.test(s));
    senarai.sort((a, b) => b.length - a.length);           // frasa panjang dahulu ("MRSM Sultan Azlan Shah" sebelum "Sultan Azlan Shah")
    const frasa = senarai.map(s => new RegExp('(?<![\\w])' + E(s).replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/\s+/g, '[ \\t\\r\\n\\u00A0]+') + '(?![\\w])', 'gi'));
    return (html) => String(html).replace(/(^|>)([^<]+)/g, (m, a, t) => a + ikatTeks(t, frasa));
  }
  const VOID = /^<(br|img|hr|input|wbr)\b/i;
  function stackHingga(tok, k) {
    const st = [];
    for (let i = 0; i < k; i++) {
      const t = tok[i];
      if (t[0] !== '<' || VOID.test(t) || /\/>$/.test(t)) continue;
      if (t[1] === '/') st.pop(); else st.push(t);
    }
    return st;
  }
  const tutup = (st) => st.slice().reverse().map(t => '</' + t.match(/^<(\w+)/)[1] + '>').join('');

  // Peringkat pemampatan (kelas mpt1..mpt3 pada .page — lihat surat-tambahan.css)
  const MAKS_MPT = 3;

  /* paginate(seksyen, opts)
       opts.maks : tatasusunan bilangan helaian maksimum bagi setiap seksyen (null = tiada had).
     Mengembalikan { html, kiraan } — kiraan = bilangan helaian sebenar setiap seksyen. */
  function paginate(seksyen, opts) {
    const ukur = document.createElement('div');
    ukur.style.cssText = 'position:absolute;left:-20000px;top:0;visibility:hidden;pointer-events:none';
    document.body.appendChild(ukur);
    // muat jika blok terakhir berakhir sekurang-kurangnya 2px sebelum hujung ruang badan (ruang selamat untuk cetakan)
    const muat = (body) => {
      if (body.scrollHeight > body.clientHeight) return false;
      const akhir = body.lastElementChild;
      return !akhir || akhir.getBoundingClientRect().bottom - body.getBoundingClientRect().top <= body.clientHeight - 2;
    };
    const kosongHal = (body) => ![...body.children].some(e => !e.classList.contains('sambung') && !e.classList.contains('bk'));
    // Seperti Word: baris tandatangan ikut aliran — boleh turun hingga 12mm jika itu mengelak cebisan kecil ke halaman baharu
    const EKSTRA = 12 * 96 / 25.4;
    const isiTinggi = (body) => { const a = body.lastElementChild; return a ? a.getBoundingClientRect().bottom - body.getBoundingClientRect().top : 0; };

    const tambah = (body, html) => { body.insertAdjacentHTML('beforeend', html); return body.lastElementChild; };

    function cubaPecah(el, body, html) {
      if (el.classList.contains('ikut')) return null;      // blok 'ikut' kekal utuh (ikut blok seterusnya)
      const tgt = el.matches('[data-pecah]') ? el : el.querySelector('[data-pecah]');
      if (!tgt) return null;
      const asal = tgt.innerHTML, tok = tokenHTML(asal);
      const binaAwal = (k) => tok.slice(0, k).join('').replace(/\s+$/, '') + tutup(stackHingga(tok, k));
      let lo = 0, hi = tok.length - 1, best = 0;
      while (lo <= hi) {
        const mid = (lo + hi) >> 1;
        tgt.innerHTML = binaAwal(mid);
        if (muat(body)) { best = mid; lo = mid + 1; } else hi = mid - 1;
      }
      // perlu sekurang-kurangnya 2 baris pada halaman ini
      tgt.innerHTML = binaAwal(best);
      const lh = parseFloat(getComputedStyle(tgt).lineHeight) || 20;
      if (best === 0 || tgt.getBoundingClientRect().height < lh * 1.9 || !muat(body)) { tgt.innerHTML = asal; return null; }
      // undur ke sempadan perkataan (token teks)
      let k = best;
      while (k > 0 && tok[k - 1][0] === '<' && tok[k - 1][1] !== '/') k--;
      tgt.innerHTML = binaAwal(k);
      tgt.classList.add('terpecah');
      const st = stackHingga(tok, k);
      const baki = st.join('') + tok.slice(k).join('');
      const t = document.createElement('template'); t.innerHTML = html.trim();
      const klon = t.content.firstElementChild;
      const kt = klon.matches('[data-pecah]') ? klon : klon.querySelector('[data-pecah]');
      kt.innerHTML = baki;
      klon.querySelectorAll('.lbl').forEach(x => x.remove());
      klon.classList.add('sambungan');
      return klon.outerHTML;
    }

    // Susun SATU seksyen pada peringkat pemampatan `aras` (0 = biasa). Mengembalikan senarai elemen halaman.
    function susunSek(sek, aras) {
      const hal = [];
      const halBaru = (sambungan) => {
        const pg = document.createElement('section');
        pg.className = 'page' + (opts.draf ? ' draf' : '') + (sek.ttd ? '' : ' tanpa-ttd') + (aras ? ' mpt' + aras : '');
        pg.innerHTML = `<div class="pg-body"></div><div class="pg-foot">${sek.ttd ? TTD : ''}<div class="next"></div><div class="pg-no"></div><div class="pg-ruj"></div></div>`;
        pg.dataset.ruj = sek.rujAtas ? '1' : '';
        ukur.appendChild(pg); hal.push(pg);
        const body = pg.querySelector('.pg-body');
        if (sambungan && sek.sambung) body.insertAdjacentHTML('beforeend', sek.sambung.replace(/class="b /g, 'class="b sambung '));
        return body;
      };
      const muatEkstra = (body) => isiTinggi(body) <= body.clientHeight - 2 + EKSTRA;

      let body = halBaru(false), pertama = true, kawal = 0;
      const q = sek.blok.slice();
      while (q.length) {
        if (++kawal > 4000 || hal.length > 60) { ukur.remove(); throw new Error('Penomboran halaman gagal (gelung): ' + String(q[0]).replace(/<[^>]+>/g, ' ').slice(0, 120)); }
        const html = q.shift();
        if (!pertama && /class="b bk"/.test(html) && kosongHal(body)) continue; // tiada baris kosong di atas halaman sambungan
        const el = tambah(body, html);
        if (muat(body)) continue;
        // baki seksyen muat jika kaki halaman diturunkan sedikit? (elak cebisan kecil sendirian di halaman baharu)
        if (sek.ttd && q.length <= 30) {
          const lain = q.map(h => tambah(body, h));
          if (muatEkstra(body)) { q.length = 0; continue; }
          lain.forEach(e => e.remove());
        }
        const sisa = cubaPecah(el, body, html);
        if (sisa) { q.unshift(sisa); body = halBaru(true); pertama = false; continue; }
        el.remove();
        const pindah = [html];
        while (body.lastElementChild && !body.lastElementChild.classList.contains('sambung') &&
               (body.lastElementChild.classList.contains('ikut') || body.lastElementChild.classList.contains('bk'))) {
          const akhir = body.lastElementChild;
          pindah.unshift(akhir.outerHTML); akhir.remove();
        }
        while (pindah.length > 1 && /class="b bk"/.test(pindah[0])) pindah.shift();
        if (kosongHal(body)) {               // blok lebih besar daripada satu halaman — letak juga (ditanda limpah)
          pindah.forEach(h => tambah(body, h)); body = halBaru(true); pertama = false; continue;
        }
        body = halBaru(true); pertama = false;
        q.unshift(...pindah);
      }
      // buang halaman yang tidak berisi kandungan (boleh terhasil selepas blok terakhir dipindah)
      for (let i = hal.length - 1; i >= 0; i--) {
        if (kosongHal(hal[i].querySelector('.pg-body'))) { hal[i].remove(); hal.splice(i, 1); }
      }
      return hal;
    }

    const halaman = [], kiraan = [];
    seksyen.forEach((sek, i) => {
      const had = opts.maks ? opts.maks[i] : 0;
      let aras = 0, hal = susunSek(sek, aras);
      // v2.1: jika melebihi bilangan helaian asas (cth. tajuk kerja > 4 baris), mampatkan jarak baris kosong secara berperingkat
      while (had && hal.length > had && aras < MAKS_MPT) {
        hal.forEach(p => p.remove());
        hal = susunSek(sek, ++aras);
      }
      kiraan.push(hal.length);
      halaman.push(...hal);
    });

    // Kaki halaman ikut SST 2026: "...N/-" (kanan) dan "-N-" (tengah) pada halaman ini,
    // baris rujukan italik di kiri bawah pada halaman surat utama kecuali halaman terakhir surat.
    // Halaman terakhir dokumen tiada nombor.
    const n = halaman.length;
    const akhirSurat = halaman.reduce((a, pg, i) => (pg.dataset.ruj ? i : a), -1);
    halaman.forEach((pg, i) => {
      if (i < n - 1) {
        pg.querySelector('.next').textContent = `...${i + 1}/-`;
        pg.querySelector('.pg-no').textContent = `-${i + 1}-`;
      }
      if (pg.dataset.ruj && i < akhirSurat) pg.querySelector('.pg-ruj').textContent = opts.rujBawah;
      const b = pg.querySelector('.pg-body'), lebih = isiTinggi(b) - (b.clientHeight - 2);
      if (lebih > 0 && pg.querySelector('.ttd1')) pg.querySelector('.pg-foot').style.transform = `translateY(${Math.ceil(lebih)}px)`;
      if (lebih > EKSTRA + 1) pg.classList.add('limpah');
    });
    const html = halaman.map(p => p.outerHTML).join('');
    ukur.remove();
    return { html, kiraan };
  }

  // Tajuk rujukan (aksara) untuk menentukan bilangan helaian ASAS (LT = 7 helai). Jika tajuk sebenar lebih panjang
  // daripada ini, bilangan helaian setiap bahagian dikunci kepada asas dan jarak dimampatkan jika perlu.
  const TAJUK_ASAS = 110;

  function render(r, cfg) {
    const ikat = penyusunFrasa(cfg);
    const bina = (rec) => {
      const sek = rec.jenis === 'SH' ? seksyenSH(rec, cfg) : seksyenLT(rec, cfg);
      sek.forEach(s => { s.blok = s.blok.map(ikat); if (s.sambung) s.sambung = ikat(s.sambung); });
      return sek;
    };
    // LT (024/008): "400-5/7/1/2026(024)| 02/12/2026| 22 Jamadilakhir 1448"; SH (015): "MRSMSAS 400-...| 14/07/2026 | 1 Safar 1448H"
    const rujBawah = r.jenis === 'SH'
      ? `${U.ruj(r, cfg)}| ${U.dmy(r.tarikhSurat)} | ${r.hijri || ''}`
      : `${U.failSahaja(r, cfg)}| ${U.dmy(r.tarikhSurat)}| ${String(r.hijri || '').replace(/H$/, '')}`;
    const draf = r.status === 'Draf';
    // v2.1: bilangan helaian asas = bilangan helaian rekod yang sama dengan tajuk ringkas (LT lalai 7 helai).
    let maks = null;
    const tajuk = String(r.tajuk || '');
    if (tajuk.length > TAJUK_ASAS) {
      maks = paginate(bina({ ...r, tajuk: tajuk.slice(0, TAJUK_ASAS) }), { draf, rujBawah, maks: null }).kiraan;
    }
    return paginate(bina(r), { draf, rujBawah, maks }).html;
  }

  window.U = U;
  window.SURAT = { render };
})();
