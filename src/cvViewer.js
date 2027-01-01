// Same-origin CV viewer. Keeps the browser address bar on restaurantjobs.co.ke/cv
// (never shows supabase.co). Fetches the signed storage URL, then displays or
// downloads the file as a blob.
(async () => {
    const params = new URLSearchParams(window.location.search);
    const open = params.get('open');
    const root = document.getElementById('cv-root') || document.body;
    const show = (html) => { root.innerHTML = html; };

    if (!open) {
        show('<main style="font-family:system-ui,sans-serif;padding:48px 24px;text-align:center;">' +
            '<h1>Unable to open CV</h1><p>The link is missing or has expired. Please go back and click View CV again.</p></main>');
        return;
    }

    // Hide the signed supabase URL from the address bar immediately.
    history.replaceState(null, '', '/cv');
    show('<main style="font-family:system-ui,sans-serif;padding:48px 24px;text-align:center;color:#555;">Opening CV…</main>');

    try {
        const res = await fetch(open);
        if (!res.ok) throw new Error('Could not fetch CV (' + res.status + ')');
        const blob = await res.blob();
        const blobUrl = URL.createObjectURL(blob);
        const type = (blob.type || '').toLowerCase();
        const isPdf = type.includes('pdf') || open.toLowerCase().includes('.pdf');

        // Offer download + inline view. Inline embed works for PDFs in most browsers.
        const actions = '<div style="display:flex;gap:12px;justify-content:center;margin:16px 0;flex-wrap:wrap;">' +
            '<a id="cv-download" href="' + blobUrl + '" download="candidate-cv" class="btn" style="display:inline-block;padding:10px 18px;background:#0c5b47;color:#fff;border-radius:8px;text-decoration:none;font:600 14px system-ui;">Download CV</a>' +
            '<a href="/admin-dashboard.html" style="display:inline-block;padding:10px 18px;border:1px solid #ccc;border-radius:8px;text-decoration:none;font:600 14px system-ui;color:#333;">Back to dashboard</a>' +
            '</div>';

        if (isPdf) {
            show('<main style="font-family:system-ui,sans-serif;padding:16px 20px;max-width:1100px;margin:0 auto;">' +
                '<div style="display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap;">' +
                '<h1 style="margin:0;font-size:1.3rem;">Candidate CV</h1>' + actions + '</div>' +
                '<iframe src="' + blobUrl + '" title="Candidate CV" style="width:100%;height:82vh;border:1px solid #ddd;border-radius:8px;background:#f7f7f7;"></iframe>' +
                '</main>');
        } else {
            // Word docs can't be rendered inline reliably — trigger download.
            show('<main style="font-family:system-ui,sans-serif;padding:48px 24px;text-align:center;">' +
                '<h1>CV ready</h1><p style="color:#666;">This file type can\'t be previewed in the browser. Download it to view.</p>' + actions + '</main>');
            document.getElementById('cv-download')?.click();
        }
    } catch (err) {
        console.error(err);
        show('<main style="font-family:system-ui,sans-serif;padding:48px 24px;text-align:center;">' +
            '<h1>Unable to open CV</h1><p style="color:#666;">' + (err.message || 'The link may have expired.') + '</p>' +
            '<p><a href="/admin-dashboard.html">Back to dashboard</a></p></main>');
    }
})();
