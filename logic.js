// Token Translator — plain-language safety card logic.
// Pure functions, no network. Used by index.html (inlined at build time)
// and by tests/test_logic.js under Node.
//
// Input shape (normalized from CoinGecko onchain responses):
// { name, symbol, address, priceUsd, fdvUsd, liquidityUsd, volume24hUsd,
//   holders, top10Pct, gtScore, mintAuthority, freezeAuthority, isHoneypot }
// Any field may be null when the API does not provide it -> "no data",
// never invented.

(function (root) {
  'use strict';

  var STR = {
    en: {
      greenTitle: 'Looks established',
      greenSummary: 'Lots of people hold this coin and trading it is usually smooth.',
      yellowTitle: 'Be careful',
      yellowSummary: 'This coin has some warning signs, so slow down and learn first.',
      redTitle: 'High risk for beginners',
      redSummary: 'This coin looks dangerous for a beginner right now.',
      greenNext: 'This token looks established, but prices can still fall fast. Only use money you can afford to lose, and double-check the address before buying.',
      yellowNext: 'Some warning signs. Learn more first, start very small if at all, and never rush because someone online told you to buy.',
      redNext: 'Do not buy this as a beginner. The warning signs below mean you could lose everything or be unable to sell.',
      honeypot: 'It may be impossible to sell this token back (a "honeypot" trap).',
      mintOn: 'The creator can still create unlimited new coins, which can make yours worth less.',
      mintOff: 'The creator cannot create new coins anymore. That is a good sign.',
      freezeOn: 'The creator can freeze your coins so you cannot move or sell them.',
      freezeOff: 'Nobody can freeze your coins. That is a good sign.',
      liqTiny: 'Almost no money sits in the trading pool, so selling could be very hard or move the price a lot.',
      liqSmall: 'Only a small amount of money sits in the trading pool, so prices can jump around a lot.',
      liqOk: 'A healthy amount of money sits in the trading pool, so buying and selling is usually smooth.',
      holdersFew: 'Very few people hold this token, so it is easy for a few wallets to control the price.',
      holdersMany: 'Many people hold this token, which usually means it is more established.',
      top10High: 'The 10 biggest wallets own almost everything, so they can crash the price by selling.',
      top10Mid: 'The 10 biggest wallets own a large share, so their selling could move the price.',
      top10Ok: 'Ownership is spread out; no small group owns most of the token.',
      gtLow: 'CoinGecko\u2019s trust score for this token is low.',
      gtHigh: 'CoinGecko\u2019s trust score for this token is high.',
      noData: 'no data'
    },
    id: {
      greenTitle: 'Terlihat mapan',
      greenSummary: 'Banyak orang memegang koin ini dan jual-belinya biasanya lancar.',
      yellowTitle: 'Hati-hati',
      yellowSummary: 'Koin ini punya tanda peringatan, jadi pelan-pelan dan pelajari dulu.',
      redTitle: 'Risiko tinggi untuk pemula',
      redSummary: 'Koin ini terlihat berbahaya untuk pemula saat ini.',
      greenNext: 'Token ini terlihat mapan, tapi harga tetap bisa turun cepat. Pakai uang yang siap hilang saja, dan cek lagi alamatnya sebelum membeli.',
      yellowNext: 'Ada tanda peringatan. Pelajari dulu, mulai dari sangat kecil kalau tetap mau, dan jangan terburu-buru karena disuruh orang di internet.',
      redNext: 'Jangan beli ini sebagai pemula. Tanda peringatan di bawah berarti kamu bisa kehilangan semuanya atau tidak bisa menjual.',
      honeypot: 'Token ini mungkin tidak bisa dijual kembali (jebakan "honeypot").',
      mintOn: 'Pembuatnya masih bisa membuat koin baru tanpa batas, sehingga koinmu bisa jadi kurang berharga.',
      mintOff: 'Pembuatnya tidak bisa membuat koin baru lagi. Itu tanda yang baik.',
      freezeOn: 'Pembuatnya bisa membekukan koinmu sehingga tidak bisa dipindah atau dijual.',
      freezeOff: 'Tidak ada yang bisa membekukan koinmu. Itu tanda yang baik.',
      liqTiny: 'Hampir tidak ada uang di kolam perdagangan, jadi menjual bisa sangat sulit atau menggerakkan harga jauh.',
      liqSmall: 'Uang di kolam perdagangan hanya sedikit, jadi harga bisa melonjak-lonjak.',
      liqOk: 'Uang di kolam perdagangan cukup sehat, jadi jual-beli biasanya lancar.',
      holdersFew: 'Pemilik token ini sangat sedikit, jadi beberapa dompet saja mudah mengendalikan harga.',
      holdersMany: 'Banyak orang memegang token ini, biasanya berarti lebih mapan.',
      top10High: '10 dompet terbesar memiliki hampir semuanya, jadi mereka bisa menjatuhkan harga dengan menjual.',
      top10Mid: '10 dompet terbesar memiliki porsi besar, jadi penjualan mereka bisa menggerakkan harga.',
      top10Ok: 'Kepemilikan tersebar; tidak ada kelompok kecil yang memiliki sebagian besar token.',
      gtLow: 'Skor kepercayaan CoinGecko untuk token ini rendah.',
      gtHigh: 'Skor kepercayaan CoinGecko untuk token ini tinggi.',
      noData: 'tidak ada data'
    }
  };

  function num(v) {
    if (v === null || v === undefined || v === '') return null;
    var n = Number(v);
    return isFinite(n) ? n : null;
  }

  // Score 0-100 plus ordered plain-language reasons (most important first).
  function evaluate(t) {
    var reasons = []; // {key, kind: 'bad'|'warn'|'good', weight}
    var score = 50;
    var hardRed = false;

    if (t.isHoneypot === 'yes' || t.isHoneypot === true) {
      hardRed = true;
      reasons.push({ key: 'honeypot', kind: 'bad', weight: 100 });
    }

    var liq = num(t.liquidityUsd);
    if (liq !== null) {
      if (liq < 1000) { score -= 30; reasons.push({ key: 'liqTiny', kind: 'bad', weight: 90 }); }
      else if (liq < 10000) { score -= 18; reasons.push({ key: 'liqSmall', kind: 'bad', weight: 70 }); }
      else if (liq < 50000) { score -= 6; reasons.push({ key: 'liqSmall', kind: 'warn', weight: 40 }); }
      else { score += 18; reasons.push({ key: 'liqOk', kind: 'good', weight: 50 }); }
    }

    var holders = num(t.holders);
    if (holders !== null) {
      if (holders < 100) { score -= 20; reasons.push({ key: 'holdersFew', kind: 'bad', weight: 80 }); }
      else if (holders < 1000) { score -= 10; reasons.push({ key: 'holdersFew', kind: 'warn', weight: 55 }); }
      else if (holders >= 10000) { score += 14; reasons.push({ key: 'holdersMany', kind: 'good', weight: 45 }); }
    }

    var top10 = num(t.top10Pct);
    if (top10 !== null) {
      if (top10 > 90) { score -= 22; reasons.push({ key: 'top10High', kind: 'bad', weight: 85 }); }
      else if (top10 > 70) { score -= 10; reasons.push({ key: 'top10Mid', kind: 'warn', weight: 60 }); }
      else { score += 8; reasons.push({ key: 'top10Ok', kind: 'good', weight: 35 }); }
    }

    if (t.mintAuthority === 'yes') { score -= 14; reasons.push({ key: 'mintOn', kind: 'bad', weight: 75 }); }
    else if (t.mintAuthority === 'no') { score += 6; reasons.push({ key: 'mintOff', kind: 'good', weight: 30 }); }

    if (t.freezeAuthority === 'yes') { score -= 14; reasons.push({ key: 'freezeOn', kind: 'bad', weight: 75 }); }
    else if (t.freezeAuthority === 'no') { score += 6; reasons.push({ key: 'freezeOff', kind: 'good', weight: 30 }); }

    var gt = num(t.gtScore);
    if (gt !== null) {
      if (gt < 40) { score -= 10; reasons.push({ key: 'gtLow', kind: 'warn', weight: 65 }); }
      else if (gt >= 70) { score += 10; reasons.push({ key: 'gtHigh', kind: 'good', weight: 40 }); }
    }

    score = Math.max(0, Math.min(100, Math.round(score)));
    var light = hardRed || score < 40 ? 'red' : score < 65 ? 'yellow' : 'green';

    reasons.sort(function (a, b) { return b.weight - a.weight; });
    // Show the 3 most important reasons; for green, prefer good signs first.
    var top;
    if (light === 'green') {
      var goods = reasons.filter(function (r) { return r.kind === 'good'; });
      var rest = reasons.filter(function (r) { return r.kind !== 'good'; });
      top = goods.concat(rest).slice(0, 3);
    } else {
      top = reasons.slice(0, 3);
    }
    return { score: score, light: light, reasons: top, allReasons: reasons };
  }

  function fmtUsd(v, lang) {
    var n = num(v);
    if (n === null) return STR[lang].noData;
    if (n >= 1e9) return '$' + (n / 1e9).toFixed(2) + (lang === 'id' ? ' miliar' : 'B');
    if (n >= 1e6) return '$' + (n / 1e6).toFixed(2) + (lang === 'id' ? ' juta' : 'M');
    if (n >= 1e3) return '$' + (n / 1e3).toFixed(1) + (lang === 'id' ? ' ribu' : 'K');
    if (n >= 1) return '$' + n.toFixed(2);
    if (n > 0) return '$' + n.toPrecision(2);
    return '$0';
  }

  function fmtPrice(v, lang) {
    var n = num(v);
    if (n === null) return STR[lang].noData;
    if (n >= 1) return '$' + n.toFixed(2);
    if (n >= 0.01) return '$' + n.toFixed(4);
    return '$' + n.toPrecision(2);
  }

  function fmtCount(v, lang) {
    var n = num(v);
    if (n === null) return STR[lang].noData;
    return Math.round(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, lang === 'id' ? '.' : ',');
  }

  // Everyday comparison for pool liquidity (analogy, not data).
  function liquidityAnalogy(v, lang) {
    var n = num(v);
    if (n === null) return '';
    var table = {
      en: [
        [1000, 'less than a small street stall\u2019s daily cash box'],
        [10000, 'about a small shop\u2019s cash drawer'],
        [50000, 'about a busy minimarket\u2019s cash drawer'],
        [500000, 'about a supermarket\u2019s daily takings'],
        [Infinity, 'like a big supermarket chain\u2019s cash reserve']
      ],
      id: [
        [1000, 'lebih kecil dari kotak uang harian warung kecil'],
        [10000, 'sekitar laci kas toko kecil'],
        [50000, 'sekitar laci kas minimarket yang ramai'],
        [500000, 'sekitar omzet harian supermarket'],
        [Infinity, 'seperti cadangan kas jaringan supermarket besar']
      ]
    };
    var rows = table[lang];
    for (var i = 0; i < rows.length; i++) {
      if (n < rows[i][0]) return rows[i][1];
    }
    return rows[rows.length - 1][1];
  }

  var api = { STR: STR, evaluate: evaluate, fmtUsd: fmtUsd, fmtPrice: fmtPrice, fmtCount: fmtCount, liquidityAnalogy: liquidityAnalogy };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.TokenTranslator = api;
})(typeof window !== 'undefined' ? window : globalThis);
