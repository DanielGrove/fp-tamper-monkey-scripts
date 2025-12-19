// ==UserScript==
// @name         FLEX5 - Force PDFs to Open in Tab
// @namespace    http://tampermonkey.net/
// @version      2.0
// @match        https://fpp.flexrentalsolutions.com/*
// @grant        none
// @run-at       document-start
// ==/UserScript==

(function () {
    'use strict';

    console.log('[FLEX5] PDF interceptor active');

    function isPdfResponse(headers) {
        const ct = headers.get('content-type') || '';
        const cd = headers.get('content-disposition') || '';
        return ct.includes('pdf') || cd.toLowerCase().includes('pdf');
    }

    async function openPdfFromUrl(url) {
        console.log('[FLEX5] Fetching PDF manually:', url);

        const res = await fetch(url, {
            credentials: 'include'
        });

        if (!isPdfResponse(res.headers)) return;

        const blob = await res.blob();
        const blobUrl = URL.createObjectURL(blob);
        window.open(blobUrl, '_blank');
    }

    // 1️⃣ Kill PDF navigations BEFORE they download
    document.addEventListener('click', function (e) {
        let el = e.target.closest('a');
        if (!el || !el.href) return;

        const href = el.href.toLowerCase();

        if (href.includes('.pdf') || href.includes('report') || el.download) {
            e.preventDefault();
            e.stopImmediatePropagation();
            openPdfFromUrl(el.href);
        }
    }, true);

    // 2️⃣ Catch window.location based downloads
    const originalAssign = window.location.assign;
    window.location.assign = function (url) {
        if (String(url).toLowerCase().includes('pdf')) {
            openPdfFromUrl(url);
        } else {
            originalAssign.call(window.location, url);
        }
    };

    // 3️⃣ Catch fetch-based PDFs
    const originalFetch = window.fetch;
    window.fetch = async function (...args) {
        const res = await originalFetch(...args);
        if (isPdfResponse(res.headers)) {
            const clone = res.clone();
            const blob = await clone.blob();
            const blobUrl = URL.createObjectURL(blob);
            window.open(blobUrl, '_blank');
        }
        return res;
    };
})();