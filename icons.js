(() => {
const icons={
 demoDay:'<path d="M29 44h6v10h-6zM21 55h22" stroke="#d6edff"/><rect x="4" y="9" width="56" height="36" rx="6" fill="#aed9ed"/><path d="M17 35v-7m10 7V23m10 12v-9m10 9V17" fill="none" stroke="#164c66" stroke-width="6"/>',
 power:'<path d="M19 12a23 23 0 1 0 26 0M32 5v24" fill="none" stroke="currentColor" stroke-width="7"/>',
 city:'<path d="M7 54V24h17V9h18v20h15v25Z" fill="#80cff5"/><path d="M25 53V9h17v44Z" fill="#ffce67"/><path d="M14 31h4m-4 8h4m13-20h5m-5 9h5m-5 9h5m11 0h4m-4 8h4M4 55h56" stroke="#244864"/>',
 cooling:'<circle cx="32" cy="32" r="28" fill="#19374f"/><g fill="#69e9ff" stroke="none"><path id="fanblade" d="M31 31Q13 19 24 12Q40 4 40 16Z"/><path d="M33 31Q45 13 52 24Q60 40 48 40ZM33 33Q51 45 40 52Q24 60 24 48ZM31 33Q19 51 12 40Q4 24 16 24Z"/></g><circle cx="32" cy="32" r="6" fill="#e9f7ff"/>',
 cash:'<g transform="rotate(-12 30 32)"><rect x="5" y="19" width="54" height="36" rx="5" fill="#249366"/><rect x="5" y="12" width="54" height="35" rx="5" fill="#6af898"/><path d="M12 23q5 0 5-5h30q0 5 5 5v13q-5 0-5 5H17q0-5-5-5Z" fill="#3ec377" stroke="#238255" stroke-width="2"/><circle cx="32" cy="29" r="10" fill="#96ff9e" stroke="none"/><path d="M32 21v16m4-13q-9-3-8 2c0 4 9 2 8 6q0 4-8 2" stroke="#167448" fill="none" stroke-width="2.6"/></g>',
 terminal:'<path d="M26 39v11H15v6h34v-6H38V39" fill="#a0c5db"/><rect x="5" y="7" width="54" height="39" rx="7" fill="#e5f4ff"/><rect x="11" y="13" width="42" height="26" rx="3" fill="#16314b"/><path d="m19 21 6 5-6 5m12 0h9" stroke="#62ffce" stroke-width="4" fill="none"/>',
 shop:'<path d="M11 23h42v33H11z" fill="#ffe9b1"/><path d="M19 34h12v22H19zm19 0h9v12h-9z" fill="#53ced9"/><path d="M14 8h36l9 14q1 14-13 7-7 7-14 0-7 7-14 0Q4 36 5 22Z" fill="#ff6148"/><path d="m22 10-5 12q0 11 10 6l2-18m6 0 2 18q11 4 10-6l-5-12" stroke="none" fill="#fff6d7"/><path d="M4 22h55" stroke-width="2"/>',
 delivery:'<path d="M7 17 31 6l26 11v29L32 58 7 46Z" fill="#f4a03b"/><path d="M32 58V30l25-13v29Z" fill="#d97938"/><path d="M7 17 32 5l25 12-25 13Z" fill="#ffda76"/><path d="m17 13 25 12v11l7-4V21L24 9Z" stroke="none" fill="#ffecc3"/><path d="M13 35v7l12 6v-8Z" fill="white" stroke-width="1.5"/>',
 grid:'<path d="M29 4h22L37 25h16L19 60l7-26H11Z" fill="#ffb51e"/><path d="M31 8h13L29 29h15L25 48l5-17H17Z" fill="#ffed72" stroke="none"/>',
 hall:'<path d="M8 25 32 7l24 18v30H8Z" fill="#abc5de"/><path d="M15 28h34v27H15z" fill="#344b69"/><path d="M20 34h24m-24 7h24m-24 7h24" stroke="#6ff6dd"/><path d="M3 23 32 3l29 20-5 7L32 13 8 30Z" fill="#528ff4"/>',
 rig:'<rect x="10" y="4" width="44" height="55" rx="6" fill="#b5d4ec"/><rect x="17" y="11" width="30" height="40" rx="3" fill="#2c475b"/><circle cx="32" cy="26" r="9" fill="#51f7bc"/><path d="M23 43h17" stroke="#62d7ff"/>',
 sound:'<path fill="white" d="M7 24h11L34 11v42L18 40H7Z"/><path d="M42 23q8 9 0 18m7-28q18 19 0 38" stroke="white" fill="none" stroke-width="5"/>',
 muted:'<path fill="white" d="M7 24h11L34 11v42L18 40H7Z"/><path d="m43 25 13 14m0-14L43 39" stroke="#ff8866" stroke-width="5"/>',
 pause:'<path d="M22 16v32m20-32v32" stroke="white" stroke-width="11"/>',
 close:'<path d="m17 17 30 30m0-30L17 47" stroke="white" stroke-width="8"/>',
 arrow:'<path d="M21 6h22v23h13L32 57 8 29h13Z" stroke-width="5" fill="#ffac16"/><path d="M25 10h14v23h8L32 49 17 33h8Z" fill="#ffe441" stroke="none"/><path d="M27 14h9" stroke="white" stroke-width="4"/>',
 chip:'<g stroke="#76ecff" fill="none" stroke-width="4"><path d="M19 6v10M32 6v10M45 6v10M19 48v10m13-10v10m13-10v10M6 19h10M6 32h10M6 45h10m32-26h10M48 32h10M48 45h10"/><rect x="14" y="14" width="36" height="36" rx="6"/><path d="M24 24h16v16H24z" fill="#76ecff"/></g>',
 heat:'<path d="M25 35V12a7 7 0 0 1 14 0v23a12 12 0 1 1-14 0Z" stroke="#ffb266" fill="none" stroke-width="5"/><path d="M32 27v20" stroke="#ffb266" stroke-width="6"/>',
 back:'<path d="M56 25H29V11L6 32l23 21V39h27Z" fill="#ffedab"/>'
};
window.icon=name=>'<svg aria-hidden="true" viewBox="0 0 64 64" stroke="#142439" stroke-width="3.7" stroke-linejoin="round" stroke-linecap="round">'+(icons[name]||'')+'</svg>';
document.querySelectorAll('[data-icon]').forEach(el=>el.innerHTML=icon(el.dataset.icon));
})();
