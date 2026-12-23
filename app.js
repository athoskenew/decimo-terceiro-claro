(function () {
  'use strict';

  var DEP_MENSAL = 189.59;
  var DESC_SIMP_MENSAL = 607.20;
  var TETO_INSS = 951.63;
  var FAIXAS_INSS = [
    { lim: 1518.00, aliq: 0.075 },
    { lim: 2793.88, aliq: 0.09 },
    { lim: 4190.83, aliq: 0.12 },
    { lim: 8157.41, aliq: 0.14 }
  ];
  var DIAS_MES = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
  var NOMES_MES = [
    'Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho',
    'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'
  ];

  function $(id) { return document.getElementById(id); }

  function num(el, fallback) {
    if (!el) return fallback || 0;
    var s = String(el.value == null ? '' : el.value).trim();
    if (!s) return fallback || 0;
    s = s.replace(/[R$\s%]/g, '');
    if (s.indexOf(',') !== -1) {
      s = s.replace(/\./g, '').replace(',', '.');
    } else if (/^\d{1,3}(\.\d{3})+$/.test(s)) {
      s = s.replace(/\./g, '');
    }
    var n = parseFloat(s);
    return isFinite(n) ? n : (fallback || 0);
  }

  function brl(v) {
    return 'R$ ' + Number(v || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  }

  function pct(v) {
    return Number(v || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + '%';
  }

  function calcINSS(bruto) {
    if (bruto <= 0) return 0;
    var prev = 0;
    var total = 0;
    for (var i = 0; i < FAIXAS_INSS.length; i++) {
      var f = FAIXAS_INSS[i];
      if (bruto <= prev) break;
      var base = Math.min(bruto, f.lim) - prev;
      total += base * f.aliq;
      prev = f.lim;
    }
    return Math.round(Math.min(total, TETO_INSS) * 100) / 100;
  }

  function calcIRRF(bruto, inss, dep) {
    if (bruto <= 0) return { ir: 0, regime: 'Isento' };
    var dedLegal = inss + Math.max(0, dep) * DEP_MENSAL;
    var usaSimp = DESC_SIMP_MENSAL > dedLegal;
    var dedUsada = usaSimp ? DESC_SIMP_MENSAL : dedLegal;
    var base = Math.max(0, bruto - dedUsada);
    var ir = 0;
    if (base <= 2428.80) ir = 0;
    else if (base <= 2826.65) ir = Math.max(0, base * 0.075 - 182.16);
    else if (base <= 3751.05) ir = Math.max(0, base * 0.15 - 394.16);
    else if (base <= 4664.68) ir = Math.max(0, base * 0.225 - 675.49);
    else ir = Math.max(0, base * 0.275 - 908.73);
    ir = Math.round(ir * 100) / 100;
    return {
      ir: ir,
      regime: ir === 0 ? 'Isento' : (usaSimp ? 'Desconto simplificado (R$ 607,20)' : 'Deduções legais (INSS + dep.)')
    };
  }

  function setModo(modo) {
    var pParc = $('panel-parcelas');
    var pAdm = $('panel-admissao');
    if (pParc) pParc.hidden = (modo !== 'parcelas');
    if (pAdm) pAdm.hidden = (modo !== 'admissao');
    calcular();
  }

  function calcular() {
    var seg = $('modo-seg');
    var modo = seg ? (seg.value || 'parcelas') : 'parcelas';

    var salario, mediaVar, avos, dep, unica, avosList, obsTexto;

    if (modo === 'parcelas') {
      salario = Math.max(0, num($('sal-bruto'), 3500));
      mediaVar = Math.max(0, num($('media-var'), 0));
      avos = Math.max(1, Math.min(12, Math.round(num($('meses-trab'), 12))));
      dep = Math.max(0, Math.min(20, Math.round(num($('dep-num'), 0))));
      var tipoEl = $('tipo-pag');
      unica = tipoEl ? (tipoEl.value === 'unica') : false;
      avosList = null;
      obsTexto = 'Cálculo para ' + avos + '/12 avos sobre ' + brl(salario + mediaVar) + '. ';
    } else {
      salario = Math.max(0, num($('adm-sal'), 3500));
      mediaVar = 0;
      var mesAdm = Math.max(1, Math.min(12, Math.round(num($('adm-mes'), 3))));
      var maxDias = DIAS_MES[mesAdm - 1];
      var diaAdm = Math.max(1, Math.min(maxDias, Math.round(num($('adm-dia'), 10))));
      dep = Math.max(0, Math.min(20, Math.round(num($('adm-dep'), 0))));
      unica = false;

      var diasNoMes = maxDias - diaAdm + 1;
      var contaMesAdm = diasNoMes >= 15;
      avosList = [];
      avos = 0;
      for (var m = 1; m <= 12; m++) {
        var conta = (m > mesAdm) || (m === mesAdm && contaMesAdm);
        avosList.push(conta);
        if (conta) avos++;
      }
      obsTexto = 'Admissão em ' + String(diaAdm).padStart(2, '0') + '/' + String(mesAdm).padStart(2, '0') +
        ' (' + NOMES_MES[mesAdm - 1] + '): ' + diasNoMes + ' dias no mês de entrada — ' +
        (contaMesAdm ? 'conta como 1 avo (≥ 15 dias).' : 'não conta como avo (< 15 dias).') + ' Total: ' + avos + '/12 avos. ';
    }

    var bruto = Math.round(((salario + mediaVar) * (avos / 12)) * 100) / 100;
    var inss = calcINSS(bruto);
    var irObj = calcIRRF(bruto, inss, dep);
    var irrf = irObj.ir;
    var p1 = unica ? 0 : Math.round((bruto / 2) * 100) / 100;
    var liquidoTotal = Math.max(0, Math.round((bruto - inss - irrf) * 100) / 100);
    var p2 = unica ? liquidoTotal : Math.max(0, Math.round((liquidoTotal - p1) * 100) / 100);
    var fgts = Math.round((bruto * 0.08) * 100) / 100;
    var aliqDesc = bruto > 0 ? ((inss + irrf) / bruto) * 100 : 0;

    $('res-label').textContent = unica ? '13º líquido (parcela única)' : 'Total líquido do 13º (1ª + 2ª)';
    $('res-valor').textContent = brl(liquidoTotal);
    $('res-sub').textContent = 'Bruto ' + brl(bruto) + ' (' + avos + '/12) · Descontos totais ' + brl(inss + irrf) + ' (' + pct(aliqDesc) + ')';

    $('card-p1-lbl').textContent = unica ? '1ª Parcela' : '1ª Parcela (até 30/nov)';
    $('card-p1-val').textContent = unica ? 'Parcela única' : brl(p1);
    $('card-p1-sub').textContent = unica ? 'Sem adiantamento separado' : '50% do bruto, sem descontos';

    $('card-p2-lbl').textContent = unica ? 'Pagamento único' : '2ª Parcela (até 20/dez)';
    $('card-p2-val').textContent = brl(p2);
    $('card-p2-sub').textContent = 'Já descontados INSS e IRRF';

    $('det-bruto').textContent = brl(bruto);
    $('det-inss').textContent = '- ' + brl(inss);
    $('det-irrf').textContent = irrf > 0 ? ('- ' + brl(irrf)) : 'Isento (R$ 0,00)';
    $('det-fgts').textContent = brl(fgts) + ' (pago pela empresa)';
    $('res-note').textContent = obsTexto + 'IRRF com tributação exclusiva na fonte (' + irObj.regime + '). O FGTS (8%) é depositado pelo empregador e não sai do seu líquido.';

    if (window.DecimoVisual) {
      window.DecimoVisual.render($('fig'), {
        bruto: bruto,
        p1: p1,
        p2: p2,
        inss: inss,
        irrf: irrf,
        avos: avos,
        unica: unica,
        avosList: avosList
      });
    }
  }

  function init() {
    var seg = $('modo-seg');
    if (seg) {
      seg.addEventListener('change', function () { setModo(seg.value); });
      seg.addEventListener('input', function () { setModo(seg.value); });
    }

    var ids = ['sal-bruto', 'media-var', 'meses-trab', 'dep-num', 'tipo-pag', 'adm-sal', 'adm-mes', 'adm-dia', 'adm-dep'];
    ids.forEach(function (id) {
      var el = $(id);
      if (!el) return;
      el.addEventListener('input', calcular);
      el.addEventListener('change', calcular);
    });

    var quickBtns = document.querySelectorAll('.quick-btn[data-meses]');
    quickBtns.forEach(function (btn) {
      btn.addEventListener('click', function () {
        var mEl = $('meses-trab');
        if (mEl) {
          mEl.value = btn.getAttribute('data-meses');
          calcular();
        }
      });
    });

    calcular();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
