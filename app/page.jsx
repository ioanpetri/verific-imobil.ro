import Script from 'next/script'
export default function Page(){return <>
<header className="top"><div className="shell"><div className="brand"><div className="logo" id="logo"></div>Verific Imobil</div><nav className="navlinks" aria-label="Navigare"><button data-page="form">Analiză nouă</button><button data-page="report" hidden>Raport</button><button data-page="compare" id="saved">Compară</button><button id="help">Cum funcționează?</button></nav></div></header>
<main className="shell main">
<section id="form" className="page active"><div className="landing"><div className="intro">
<div className="location"><span id="pin"></span> Cluj-Napoca</div>
<h1>Ce merită să știi<br/>înainte să <em>cumperi.</em></h1>
<p className="lead">Analizează prețul, confortul și riscurile unui apartament, direct din anunț.</p>
<form id="analyze" noValidate>
<label htmlFor="listingUrl">Linkul anunțului</label>
<input id="listingUrl" type="url" inputMode="url" autoComplete="off" maxLength="2048" placeholder="https://www.imobiliare.ro/oferta/…" />
<div id="importNotice" role="status"></div>
<div id="descriptionPanel" hidden>
<label htmlFor="listing">Descrierea anunțului</label>
<textarea id="listing" maxLength="16000" rows="5" aria-describedby="hint" placeholder="Lipește aici descrierea și prețul din anunț…"></textarea>
<small id="hint">Include cartierul, numărul de camere și suprafața utilă. Evită datele personale.</small>
</div>
<div role="alert" className="error" id="error"></div>
<button id="submit" type="submit" className="cta">Analizează apartamentul</button>
<button id="textMode" type="button" aria-controls="descriptionPanel" aria-expanded="false">Lipește direct descrierea</button>
</form>

</div><div className="portrait"><div className="photo-caption"><div>În raportul tău</div><strong>Preț, locuință și zonă</strong><span>Plus o listă de verificări pentru vizionare</span></div></div></div>
</section>
<section className="page" id="report"></section><section className="page" id="compare"></section>
</main>
<footer className="footer"><div className="shell"><span>Estimare orientativă. Nu înlocuiește un raport ANEVAR, o inspecție tehnică sau consultanța juridică.</span><button className="btn text" id="privacy">Despre date</button><button className="btn text" id="erase">Șterge rapoartele</button></div></footer>
<dialog id="dialog"><button className="close" id="close" aria-label="Închide">×</button><div id="content"></div></dialog>
<Script src="/analysis46.js" strategy="afterInteractive"/>
</>}
