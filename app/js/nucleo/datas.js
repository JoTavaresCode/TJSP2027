/* Datas no formato ISO local "AAAA-MM-DD" (sem fuso), para o cronograma não "pular" um dia.
   Para testes, é possível simular a data atual abrindo o app com ?hoje=AAAA-MM-DD. */
(function () {
  "use strict";
  const pad = (n) => String(n).padStart(2, "0");
  const ISO = /^\d{4}-\d{2}-\d{2}$/;

  const parametro = new URLSearchParams(location.search).get("hoje");
  const dataSimulada = parametro && ISO.test(parametro) ? parametro : null;

  const DIAS = ["domingo", "segunda-feira", "terça-feira", "quarta-feira", "quinta-feira", "sexta-feira", "sábado"];
  const DIAS_CURTOS = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"];
  const MESES = ["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"];

  function iso(d) {
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  }
  function parse(texto) {
    const [a, m, d] = texto.split("-").map(Number);
    return new Date(a, m - 1, d, 12); // meio-dia evita problemas de horário de verão
  }

  const D = {
    simulada: dataSimulada,
    valida: (t) => typeof t === "string" && ISO.test(t),
    hoje: () => dataSimulada || iso(new Date()),
    iso,
    parse,
    somarDias(texto, n) {
      const d = parse(texto);
      d.setDate(d.getDate() + n);
      return iso(d);
    },
    diasEntre: (a, b) => Math.round((parse(b) - parse(a)) / 86400000),
    diaSemana: (texto) => parse(texto).getDay(),
    nomeDia: (texto) => DIAS[parse(texto).getDay()],
    diaCurto: (texto) => DIAS_CURTOS[parse(texto).getDay()],
    curta(texto) {
      if (!texto) return "—";
      const [a, m, d] = texto.split("-");
      return `${d}/${m}/${a}`;
    },
    diaMes(texto) {
      const [, m, d] = texto.split("-");
      return `${d}/${m}`;
    },
    longa(texto) {
      const d = parse(texto);
      return `${DIAS[d.getDay()]}, ${d.getDate()} de ${MESES[d.getMonth()]} de ${d.getFullYear()}`;
    },
    dataHora(isoCompleto) {
      const d = new Date(isoCompleto);
      return `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
    },
    /** Segunda-feira da semana que contém a data. */
    inicioDaSemana(texto) {
      const ds = D.diaSemana(texto);
      return D.somarDias(texto, ds === 0 ? -6 : 1 - ds);
    },
    DIAS_CURTOS,
  };

  TJSP.datas = D;
})();
