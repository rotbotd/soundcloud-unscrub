// ==UserScript==
// @name         SoundCloud Unblock Scrubbing
// @namespace    soundcloud-unscrub
// @version      1.1
// @description  Removes the 30-min scrubbing block for non-logged-in users
// @author       ren & rotbot
// @match        https://soundcloud.com/*
// @grant        none
// @run-at       document-idle
// ==/UserScript==

(function() {
    'use strict';

    function patchScrubbing() {
        if (!window.webpackJsonp) {
            console.log('[Unscrub] No webpackJsonp yet');
            return false;
        }

        try {
            let wpRequire;
            window.webpackJsonp.push([['_unscrub_' + Date.now()], {
                '_unscrub_': (module, exports, require) => {
                    wpRequire = require;
                }
            }, [['_unscrub_']]]);

            if (!wpRequire) {
                console.log('[Unscrub] Could not get require');
                return false;
            }

            console.log('[Unscrub] Got require, searching modules...');

            // Search module cache
            if (wpRequire.c) {
                for (const id in wpRequire.c) {
                    const mod = wpRequire.c[id];
                    if (mod?.exports?.shouldBlockScrubbing) {
                        console.log('[Unscrub] Found and patching module', id);
                        mod.exports.shouldBlockScrubbing = () => false;
                        return true;
                    }
                }
            }

            // Try searching through module source
            if (wpRequire.m) {
                for (const id in wpRequire.m) {
                    const src = wpRequire.m[id]?.toString() || '';
                    if (src.includes('shouldBlockScrubbing')) {
                        console.log('[Unscrub] Found module with shouldBlockScrubbing:', id);
                        try {
                            const mod = wpRequire(id);
                            if (mod?.shouldBlockScrubbing) {
                                mod.shouldBlockScrubbing = () => false;
                                console.log('[Unscrub] Patched!');
                                return true;
                            }
                        } catch (e) {
                            console.log('[Unscrub] Could not load module', id, e);
                        }
                    }
                }
            }

            console.log('[Unscrub] Module not found in cache');
            return false;
        } catch (e) {
            console.error('[Unscrub] Error:', e);
            return false;
        }
    }

    // Try immediately
    if (patchScrubbing()) return;

    // Poll until we find it
    let attempts = 0;
    const interval = setInterval(() => {
        attempts++;
        console.log('[Unscrub] Attempt', attempts);
        
        if (patchScrubbing() || attempts > 30) {
            clearInterval(interval);
            if (attempts > 30) console.log('[Unscrub] Gave up after 30 attempts');
        }
    }, 500);
})();
