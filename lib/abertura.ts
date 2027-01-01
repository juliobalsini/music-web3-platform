/** Chave da sessão que marca a abertura como já vista (os E2E também a usam para pular a abertura). */
export const CHAVE_ABERTURA = "radioon_abertura";

/**
 * Roda no <head>, antes da 1ª pintura: na 1ª visita da sessão grava a marca e deixa a abertura (que já vem no HTML)
 * aparecer; nas seguintes, ou sem sessionStorage, marca <html data-abertura="vista"> e o CSS a esconde.
 * Assim o logo da abertura pinta junto com o HTML, e não só depois da hidratação (era o LCP de ~3,5 s no Lighthouse).
 * Texto fixo, sem dados de fora.
 */
export const SCRIPT_ABERTURA = `(function(){var d=document.documentElement;try{if(sessionStorage.getItem(${JSON.stringify(
  CHAVE_ABERTURA,
)})){d.setAttribute("data-abertura","vista")}else{sessionStorage.setItem(${JSON.stringify(CHAVE_ABERTURA)},"1")}}catch(e){d.setAttribute("data-abertura","vista")}})()`;
