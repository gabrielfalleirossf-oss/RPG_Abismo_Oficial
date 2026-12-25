(() => {
  "use strict";
  if (window.RPG_VISUAIS_RACIAIS) return;

  // Resolve from this module, not from the nested player/master page URL.
  const base = new URL("./assets/", document.currentScript.src);
  const racas = Object.freeze({
    uchiha: { arquivo: "uchiha-cenario-v80.png", cor: "#ef304f", rgb: "239,48,79" },
    ghoul: { arquivo: "ghoul-cenario-v76.png", cor: "#e63753", rgb: "230,55,83" },
    vampiro: { arquivo: "vampiro-cenario-v77.png", cor: "#d72851", rgb: "215,40,81" },
    kitsune: { arquivo: "kitsune-cenario-v77.png", cor: "#f3a246", rgb: "243,162,70" },
    fada: { arquivo: "fada-cenario-v77.png", cor: "#72d9aa", rgb: "114,217,170" },
    elfo: { arquivo: "elfo-cenario-v77.png", cor: "#3fd7c8", rgb: "63,215,200" }
  });
  const normalizar = valor => String(valor || "").normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "").trim().toLowerCase();
  const arquivo = nome => new URL(nome, base).href;
  const cenario = raca => {
    const tema = racas[normalizar(raca)];
    return tema ? arquivo(tema.arquivo) : "";
  };

  function aplicar(personagem) {
    if (document.body.dataset.rpg !== "abismo") return;
    const nome = normalizar(personagem?.raca), tema = racas[nome];
    let camada = document.getElementById("cenario-racial-v89");
    if (!tema) {
      camada?.remove();
      delete document.body.dataset.racaVisual;
      document.body.style.removeProperty("--raca-accent-v89");
      document.body.style.removeProperty("--raca-rgb-v89");
      return;
    }
    if (!camada) {
      camada = document.createElement("div");
      camada.id = "cenario-racial-v89";
      camada.setAttribute("aria-hidden", "true");
      document.body.prepend(camada);
    }
    document.body.dataset.racaVisual = nome;
    document.body.style.setProperty("--raca-accent-v89", tema.cor);
    document.body.style.setProperty("--raca-rgb-v89", tema.rgb);
    camada.style.setProperty("--cenario-racial-v89", `url("${cenario(nome)}")`);
  }

  function arteHabilidade(habilidade, personagem) {
    const elfo=window.RPG_ELFO?.arte(habilidade,personagem);if(elfo)return elfo;
    const fada=window.RPG_FADA?.arte(habilidade,personagem);if(fada)return fada;
    const kitsune=window.RPG_KITSUNE?.arte(habilidade,personagem);if(kitsune)return kitsune;
    const vampiro=window.RPG_VAMPIRO?.arte(habilidade,personagem);if(vampiro)return vampiro;
    const uchiha=window.RPG_UCHIHA?.arte(habilidade,personagem);if(uchiha)return uchiha;
    if (document.body.dataset.rpg !== "abismo" ||
        normalizar(personagem?.raca) !== "ghoul" ||
        habilidade?.origem_habilidade !== "racial") return null;
    if (["salto-kagune", "vontade-humana"].includes(habilidade.chave_racial)) return {
      url: arquivo(`ghoul/habilidades/${habilidade.chave_racial}-v92.webp`),
      alt: habilidade.chave_racial === "salto-kagune" ? "Salto de Kagune — impulso com duas Kagunes" : "Vontade Humana — retomando o controle do instinto"
    };
    const passiva = window.RPG_GHOUL_PASSIVAS?.obter(habilidade);
    if (passiva) return {
      url: arquivo(`ghoul/passivas/${habilidade.chave_racial}-v93.webp`),
      alt: `${passiva.nome} — passiva racial Ghoul`
    };
    if (!["controle-kagune", "ataque-kagune"].includes(habilidade.chave_racial)) return null;
    const etapa = Number(personagem.etapa_raca);
    const quantidade = Math.min(4, Math.max(1, (Number.isFinite(etapa) ? Math.trunc(etapa) : 0) + 1));
    return {
      quantidade,
      url: arquivo(`ghoul/expor-kagune/expor-kagune-${quantidade}.webp`),
      alt: `${habilidade.chave_racial === "ataque-kagune" ? "Ataque de Kagune" : "Expor Kagune"} — ${quantidade === 1 ? "1 kagune exposta" : `${quantidade} kagunes expostas`}`
    };
  }

  window.RPG_VISUAIS_RACIAIS = Object.freeze({ aplicar, cenario, arteHabilidade });
})();
