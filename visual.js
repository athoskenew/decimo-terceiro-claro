(function () {
  'use strict';

  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');
  }

  function brl(v) {
    return 'R$ ' + Number(v || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  }

  function renderDecimo(svg, data) {
    if (!svg || !data) return;
    var W = 520;
    var bruto = Math.max(0.01, data.bruto || 0);
    var p1 = Math.max(0, data.p1 || 0);
    var p2 = Math.max(0, data.p2 || 0);
    var inss = Math.max(0, data.inss || 0);
    var irrf = Math.max(0, data.irrf || 0);
    var unica = !!data.unica;

    var barX = 16, barY = 38, barW = W - 32, barH = 34;
    var segments = unica
      ? [
          { label: 'Líquido (parcela única)', val: p1 + p2, color: '#047857' },
          { label: 'INSS', val: inss, color: '#0284C7' },
          { label: 'IRRF', val: irrf, color: '#D97706' }
        ]
      : [
          { label: '1ª Parcela (sem desc.)', val: p1, color: '#047857' },
          { label: '2ª Parcela (líquida)', val: p2, color: '#0F766E' },
          { label: 'INSS', val: inss, color: '#0284C7' },
          { label: 'IRRF', val: irrf, color: '#D97706' }
        ];

    var parts = [];
    var H = data.avosList ? 182 : 132;
    svg.setAttribute('viewBox', '0 0 ' + W + ' ' + H);

    parts.push('<text x="16" y="22" font-size="13" font-weight="600" fill="currentColor" opacity="0.78">Composição do 13º bruto (' + esc(brl(data.bruto)) + ' · ' + esc(data.avos) + '/12 avos)</text>');
    parts.push('<rect x="' + barX + '" y="' + barY + '" width="' + barW + '" height="' + barH + '" rx="8" fill="currentColor" opacity="0.08"/>');

    var curX = barX;
    for (var i = 0; i < segments.length; i++) {
      var seg = segments[i];
      if (seg.val <= 0) continue;
      var w = (seg.val / bruto) * barW;
      if (w < 2) w = 2;
      if (curX + w > barX + barW) w = Math.max(0, barX + barW - curX);
      parts.push('<rect x="' + curX.toFixed(1) + '" y="' + barY + '" width="' + w.toFixed(1) + '" height="' + barH + '" rx="4" fill="' + seg.color + '"/>');
      curX += w;
    }

    var legY = 96;
    var colW = Math.floor((W - 32) / 2);
    var idx = 0;
    for (var j = 0; j < segments.length; j++) {
      var s = segments[j];
      var col = idx % 2;
      var row = Math.floor(idx / 2);
      var lx = 16 + col * colW;
      var ly = legY + row * 20;
      parts.push('<rect x="' + lx + '" y="' + (ly - 10) + '" width="10" height="10" rx="3" fill="' + s.color + '"/>');
      parts.push('<text x="' + (lx + 16) + '" y="' + ly + '" font-size="12" fill="currentColor" opacity="0.88">' + esc(s.label) + ': ' + esc(brl(s.val)) + '</text>');
      idx++;
    }

    if (data.avosList && data.avosList.length === 12) {
      var mNames = ['J','F','M','A','M','J','J','A','S','O','N','D'];
      var cellW = Math.floor((W - 32 - 11 * 4) / 12);
      var my = 144;
      parts.push('<text x="16" y="' + (my - 6) + '" font-size="11.5" font-weight="600" fill="currentColor" opacity="0.72">Meses contados no ano (regra dos ≥ 15 dias):</text>');
      for (var m = 0; m < 12; m++) {
        var mx = 16 + m * (cellW + 4);
        var active = data.avosList[m];
        parts.push('<rect x="' + mx + '" y="' + my + '" width="' + cellW + '" height="24" rx="5" fill="' + (active ? '#047857' : 'currentColor') + '" opacity="' + (active ? '0.92' : '0.12') + '"/>');
        parts.push('<text x="' + (mx + cellW / 2).toFixed(1) + '" y="' + (my + 16) + '" text-anchor="middle" font-size="11" font-weight="700" fill="' + (active ? '#FFFFFF' : 'currentColor') + '" opacity="' + (active ? '1' : '0.6') + '">' + mNames[m] + '</text>');
      }
    }

    svg.innerHTML = parts.join('');
  }

  window.DecimoVisual = { render: renderDecimo };
})();
