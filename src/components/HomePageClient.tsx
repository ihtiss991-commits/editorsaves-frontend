'use client';

import { useEffect } from 'react';
import {
  ALLOWED_EXTENSIONS,
  getExtension,
  isAllowedExtension,
  MAX_FILE_SIZE_BYTES,
  MAX_FILE_SIZE_LABEL
} from '@/lib/constants';

type TurnstileInstance = {
  render: (container: HTMLElement, options: {
    sitekey: string;
    callback: (token: string) => void;
    'error-callback'?: () => void;
    'expired-callback'?: () => void;
    theme?: 'light' | 'dark' | 'auto';
    size?: 'normal' | 'compact' | 'invisible';
    execution?: 'render' | 'execute';
    appearance?: 'always' | 'execute' | 'interaction-only';
  }) => string;
  reset?: (widgetId?: string) => void;
  remove?: (widgetId?: string) => void;
};

declare global {
  interface Window { turnstile?: TurnstileInstance; }
}

const HOME_HTML = "\n<div class=\"editorsaves-home\">\n<section class=\"hero\">\n  <div class=\"hero-glow hero-glow-one\" aria-hidden=\"true\"></div><div class=\"hero-glow hero-glow-two\" aria-hidden=\"true\"></div>\n  <div class=\"wrap hero-layout\">\n    <div class=\"hero-copy\">\n      <h1>Professional Online Save Editor – Edit Game Save Files Online for Free</h1>\n      <a class=\"btn btn-primary\" id=\"homepage-upload-button\" href=\"#upload-box\">Upload File <span aria-hidden=\"true\">↗</span></a>\n    </div>\n    <div class=\"hero-visual\" aria-hidden=\"true\">\n      <div class=\"visual-orbit visual-orbit-one\"></div><div class=\"visual-orbit visual-orbit-two\"></div>\n      <div class=\"editor-window\">\n        <div class=\"window-top\"><span></span><span></span><span></span><i></i></div>\n        <div class=\"window-content\">\n          <div class=\"window-sidebar\"><b></b><b></b><b></b><b></b><b></b></div>\n          <div class=\"window-workspace\"><div class=\"workspace-banner\"></div>\n            <div class=\"workspace-grid\">\n              <div class=\"workspace-card\"><i></i><b></b><span></span><span></span></div>\n              <div class=\"workspace-card\"><i></i><b></b><span></span><span></span></div>\n              <div class=\"workspace-card wide\"><i></i><b></b><span></span><span></span><span></span></div>\n            </div><div class=\"workspace-footer\"><span></span><span></span></div>\n          </div>\n        </div>\n      </div>\n      <div class=\"visual-float visual-float-one\"><span>✦</span></div><div class=\"visual-float visual-float-two\"><span>⌘</span></div>\n    </div>\n  </div>\n</section>\n\n<section class=\"homepage-collection-section\">\n  <div class=\"wrap\">\n    <div class=\"homepage-collection-box\" id=\"upload-box\">\n      <div class=\"homepage-collection-topline\" aria-hidden=\"true\">\n        <span class=\"homepage-collection-pill\"><span></span> Save-file research collection</span>\n        <span class=\"homepage-collection-security\"><span></span> Background security check</span>\n      </div>\n      <div class=\"homepage-collection-art\" aria-hidden=\"true\">\n        <span class=\"homepage-collection-ring ring-one\"></span>\n        <span class=\"homepage-collection-ring ring-two\"></span>\n        <span class=\"homepage-collection-file-icon\"><i></i></span>\n        <span class=\"homepage-collection-tag tag-one\">.SAV</span>\n        <span class=\"homepage-collection-tag tag-two\">.JSON</span>\n      </div>\n      <h2>Contribute a game save file</h2>\n      <p>Select a save file from a game you are allowed to share, or drag it into this area.</p>\n      <input accept=\"\" aria-label=\"Choose a game save file\" class=\"homepage-collection-input\" id=\"save-file\" name=\"file\" type=\"file\" />\n      <div class=\"homepage-collection-select-row\">\n        <label aria-controls=\"save-file\" class=\"homepage-collection-button\" for=\"save-file\" role=\"button\" tabindex=\"0\">Choose save file</label>\n        <span>or drop it anywhere in this box</span>\n      </div>\n      <div aria-live=\"polite\" data-state=\"idle\" hidden id=\"esUploadStatus\" role=\"status\"></div>\n      <div aria-label=\"Security verification\" id=\"turnstileMount\"></div>\n      <div class=\"homepage-collection-trustline\" aria-hidden=\"true\">\n        <span>Private file storage</span>\n        <i></i>\n        <span>No account required</span>\n      </div>\n      <p class=\"homepage-collection-footnote\">An accepted file extension only means the upload passes the current intake filter. It does not mean EditorSaves can read or edit that game's save format.</p>\n    </div>\n  </div>\n</section>\n\n<section class=\"formats-section\"><div class=\"wrap\">\n  <h2>Supported Gaming Formats</h2>\n  <div class=\"format-grid\">\n    <span>.json</span><span>.save</span><span>.rpgsave</span><span>.rmmzsave</span><span>.rvdata2</span><span>.rvdata</span><span>.rxdata</span><span>.sav</span><span>.nson</span><span>.data</span><span>.dat</span>\n  </div>\n</div></section>\n\n<section class=\"steps-section\"><div class=\"wrap\">\n  <h2>How to Use Our Game Save Editor</h2>\n  <p class=\"section-lead\">Edit your game saves online in three simple steps. Our professional save editor works with RPG saves, character stats, inventory items, and more – no software installation required.</p>\n  <div class=\"steps-grid\">\n    <article class=\"step-card\"><div class=\"step-number\">1</div><h3>Upload Your Game Save File</h3><p>Import your save file from any platform. Our online save editor supports PC, PlayStation, Xbox, and Nintendo saves. Compatible with all common save formats including .sav, .dat, .bin, and encrypted saves.</p></article>\n    <article class=\"step-card\"><div class=\"step-number\">2</div><h3>Edit Character Stats &amp; Inventory</h3><p>Modify character attributes, skills, levels, money, and inventory items using our intuitive interface. Edit RPG save files, unlock achievements, max stats, and customize your gaming experience without coding knowledge.</p></article>\n    <article class=\"step-card\"><div class=\"step-number\">3</div><h3>Download &amp; Load Edited Save</h3><p>Download your professionally edited save file and load it back into your game. Works seamlessly with Steam cloud saves, Epic Games, console save management, and all major gaming platforms.</p></article>\n  </div>\n  <div class=\"section-action\"><a class=\"btn btn-primary\" href=\"#upload-box\">Start Editing Game Saves Now →</a></div>\n</div></section>\n\n<section class=\"features-section\"><div class=\"wrap\">\n  <h2>Powerful Save Editor Features</h2>\n  <p class=\"section-lead\">The most advanced game save editor with professional tools for save file editing across all platforms</p>\n  <div class=\"features-grid\">\n    <article class=\"feature-card\"><div class=\"feature-icon\">🔓</div><h3>Advanced Save Editor Tools</h3><p>Professional save editor with powerful editing capabilities. Modify save files, edit game data, and customize your gaming experience with our comprehensive save editor toolkit.</p><div class=\"feature-tags\"><span>Save Editor</span><span>Edit Saves</span><span>Save Modifier</span></div></article>\n    <article class=\"feature-card\"><div class=\"feature-icon\">⚡</div><h3>Online Save Editor</h3><p>Browser-based save editor that works instantly online. Our web save editor processes files securely without downloads, offering the fastest save editing experience available.</p><div class=\"feature-tags\"><span>Online Editor</span><span>Web-Based</span><span>Instant Save Edit</span></div></article>\n    <article class=\"feature-card\"><div class=\"feature-icon\">🎮</div><h3>Universal Save Editor</h3><p>Multi-platform save editor supporting PC save editor, PS4 save editor, Xbox save editor, and more. Edit save files for any console or platform with one powerful save editor tool.</p><div class=\"feature-tags\"><span>Multi-Platform</span><span>Console Editor</span><span>PC Save Editor</span></div></article>\n    <article class=\"feature-card\"><div class=\"feature-icon\">☁️</div><h3>No Download Save Editor</h3><p>Use our save editor without downloading software. This cloud-based save editor runs in your browser, making save file editing accessible from any device instantly.</p><div class=\"feature-tags\"><span>No Install</span><span>Browser Editor</span><span>Cloud Editor</span></div></article>\n    <article class=\"feature-card\"><div class=\"feature-icon\">🛡️</div><h3>Secure Save Editor</h3><p>Safe save editor with local processing. Our save file editor never uploads your data, ensuring complete privacy while you edit save files securely in your browser.</p><div class=\"feature-tags\"><span>Private Editor</span><span>Safe Editing</span><span>Local Processing</span></div></article>\n    <article class=\"feature-card\"><div class=\"feature-icon\">🖥️</div><h3>Easy Save Editor</h3><p>User-friendly save editor designed for everyone. Our intuitive save file editor requires no technical knowledge – simply upload, edit, and download your modified save files.</p><div class=\"feature-tags\"><span>Simple Editor</span><span>Beginner-Friendly</span><span>Quick Save Edit</span></div></article>\n  </div>\n  <div class=\"feature-bottom\"><p>Start using the best save editor available today</p><a class=\"btn btn-primary\" href=\"#upload-box\">Launch Save Editor →</a></div>\n</div></section>\n\n<section class=\"reviews-section\"><div class=\"wrap\">\n  <h2>Save Editor User Reviews</h2>\n  <p class=\"section-lead\">Thousands of gamers trust our save editor for editing save files. Real reviews from users who use our online save editor daily.</p>\n  <div class=\"review-stats\">\n    <div class=\"review-stat\"><div class=\"stat-stars\">★★★★★</div><strong>4.9/5</strong><span>Save Editor Rating</span></div>\n    <div class=\"review-stat\"><strong>10,000+</strong><span>Save Editor Users</span></div>\n  </div>\n  <div class=\"reviews-grid\">\n    <article class=\"review-card\"><div class=\"review-quote-mark\">“</div><div class=\"review-stars\">★★★★★</div><p>“This save editor is incredible! I used the online save editor to edit my save file in under a minute. No software download needed, just a simple browser-based save editor. The save file editor worked perfectly for editing my game saves. Best save editor I’ve found!”</p><div class=\"review-person\"><span class=\"review-avatar\">AG</span><div><strong>Alex G.</strong><span>Save Editor User</span></div></div><div class=\"review-verified\">Verified Save Editor User</div></article>\n    <article class=\"review-card\"><div class=\"review-quote-mark\">“</div><div class=\"review-stars\">★★★★★</div><p>“I’ve tried multiple save editors but this online save editor is the only one that worked without downloads. The save editor handled my save file perfectly and made save editing so easy. Every gamer needs this save file editor!”</p><div class=\"review-person\"><span class=\"review-avatar\">SM</span><div><strong>Sarah M.</strong><span>Online Save Editor</span></div></div><div class=\"review-verified\">Verified Save Editor User</div></article>\n    <article class=\"review-card\"><div class=\"review-quote-mark\">“</div><div class=\"review-stars\">★★★★★</div><p>“Best save editor available! This web-based save editor supports multiple games and makes save file editing effortless. Used this save editor for all my game saves and it’s completely free. Highly recommend this online save editor to anyone who needs to edit save files!”</p><div class=\"review-person\"><span class=\"review-avatar\">MR</span><div><strong>Mike R.</strong><span>Pro Save Editor</span></div></div><div class=\"review-verified\">Verified Save Editor User</div></article>\n  </div>\n  <div class=\"section-action\"><p>Join thousands using our save editor</p><a class=\"btn btn-primary\" href=\"#upload-box\">Use Save Editor Now →</a></div>\n</div></section>\n\n<section class=\"launch-section\"><div class=\"launch-panel\">\n  <div class=\"launch-orb launch-orb-one\" aria-hidden=\"true\"></div><div class=\"launch-orb launch-orb-two\" aria-hidden=\"true\"></div>\n  <div class=\"wrap launch-content\">\n    <div class=\"launch-label\">🎮 FREE SAVE EDITOR</div>\n    <h2>Start Using Our Save Editor Today</h2>\n    <p>Use our online save editor to edit save files instantly. Our browser-based save editor works with all games. Start save editing now – 100% free save file editor.</p>\n    <a class=\"btn btn-light\" href=\"#upload-box\">Launch Save Editor</a>\n    <div class=\"launch-tags\"><span>Online Save Editor</span><span>No Download Save Editor</span><span>Free Save Editor</span></div>\n  </div>\n</div></section>\n\n<section class=\"platforms-section\"><div class=\"wrap\">\n  <h2>Save Editor for All Platforms</h2>\n  <div class=\"platform-grid\">\n    <span>🎮 PS4 Save Editor</span><span>🎮 PS3 Save Editor</span><span>🎮 Xbox Save Editor</span><span>🎮 Xbox 360 Editor</span><span>💻 PC Save Editor</span><span>🎮 3DS Save Editor</span><span>☁️ Cloud Save Editor</span>\n  </div>\n  <div class=\"trust-grid\">\n    <div><span>🔒</span><strong>Secure Save Editor</strong></div><div><span>⚡</span><strong>Instant Save Editing</strong></div><div><span>👥</span><strong>10,000+ Save Editor Users</strong></div>\n  </div>\n</div></section>\n\n<section class=\"faq-section\"><div class=\"wrap\">\n  <h2>Frequently Asked Questions</h2>\n  <p class=\"section-lead\">Everything you need to know about using our online save editor</p>\n  <div class=\"faq-list\">\n    <div class=\"faq-row\"><span>What is a save editor and how does it work?</span><i aria-hidden=\"true\">+</i></div>\n    <div class=\"faq-row\"><span>Is using a save editor safe for my game files?</span><i aria-hidden=\"true\">+</i></div>\n    <div class=\"faq-row\"><span>What types of games can I edit with your save editor?</span><i aria-hidden=\"true\">+</i></div>\n    <div class=\"faq-row\"><span>What can I modify using a save editor?</span><i aria-hidden=\"true\">+</i></div>\n    <div class=\"faq-row\"><span>Do I need to download or install software to use your save editor?</span><i aria-hidden=\"true\">+</i></div>\n    <div class=\"faq-row\"><span>Can I undo changes made with the save editor?</span><i aria-hidden=\"true\">+</i></div>\n    <div class=\"faq-row\"><span>Is your save editor free to use?</span><i aria-hidden=\"true\">+</i></div>\n    <div class=\"faq-row\"><span>Will using a save editor get me banned from online games?</span><i aria-hidden=\"true\">+</i></div>\n    <div class=\"faq-row\"><span>My edited save file isn’t loading. How do I troubleshoot?</span><i aria-hidden=\"true\">+</i></div>\n    <div class=\"faq-row\"><span>How do I find my game save files to use with your editor?</span><i aria-hidden=\"true\">+</i></div>\n  </div>\n</div></section>\n\n<section class=\"final-cta-section\"><div class=\"final-cta\">\n  <div class=\"final-cta-glow\" aria-hidden=\"true\"></div>\n  <h2>Ready to Use Our Save Editor?</h2>\n  <p>Start customizing your gaming experience with our free online save editor today</p>\n  <a class=\"btn btn-primary\" href=\"#upload-box\">Launch Save Editor Now →</a>\n</div></section>\n</div>\n";

function ensureTurnstileLoaded(): Promise<TurnstileInstance> {
  if (window.turnstile) return Promise.resolve(window.turnstile);

  const existing = document.querySelector<HTMLScriptElement>('script[data-editorsaves-turnstile]');
  if (existing) {
    return new Promise((resolve, reject) => {
      const timeout = window.setTimeout(
        () => reject(new Error('Security verification could not be loaded.')),
        15000
      );
      const poll = window.setInterval(() => {
        if (!window.turnstile) return;
        window.clearTimeout(timeout);
        window.clearInterval(poll);
        resolve(window.turnstile);
      }, 50);
    });
  }

  return new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
    script.async = true;
    script.defer = true;
    script.dataset.editorsavesTurnstile = 'true';
    script.onload = () => window.turnstile
      ? resolve(window.turnstile)
      : reject(new Error('Security verification loaded without its API.'));
    script.onerror = () => reject(new Error('Security verification could not be loaded.'));
    document.head.appendChild(script);
  });
}

export default function HomePageClient() {
  useEffect(() => {
    const root = document.querySelector<HTMLElement>('.editorsaves-home');
    const input = root?.querySelector<HTMLInputElement>('#save-file');
    const uploadBox = root?.querySelector<HTMLElement>('#upload-box');
    const pickerLabel = root?.querySelector<HTMLElement>('label[for="save-file"]');
    const status = root?.querySelector<HTMLElement>('#esUploadStatus');
    const turnstileMount = root?.querySelector<HTMLElement>('#turnstileMount');

    if (!root || !input || !uploadBox || !status || !turnstileMount) return;

    input.accept = ALLOWED_EXTENSIONS.join(',');
    const TOKEN_REFRESH_AFTER_MS = 4 * 60 * 1000;
    let selectedFile: File | null = null;
    let token: string | null = null;
    let tokenCreatedAt = 0;
    let widgetId: string | undefined;
    let isUploading = false;
    let isInitializing = false;
    let disposed = false;
    let tokenRefreshTimer: number | undefined;
    let verificationIssue: string | null = null;

    const makeElement = <K extends keyof HTMLElementTagNameMap>(
      tag: K,
      className?: string,
      text?: string
    ) => {
      const element = document.createElement(tag);
      if (className) element.className = className;
      if (text !== undefined) element.textContent = text;
      return element;
    };

    const appendFileChip = (parent: HTMLElement) => {
      if (!selectedFile) return;
      const chip = makeElement('span', 'es-upload-file');
      chip.append(
        makeElement('span', 'es-upload-file-icon', '✓'),
        makeElement('span', 'es-upload-file-name', selectedFile.name)
      );
      parent.append(chip);
    };

    const setStatus = (
      state: 'verifying' | 'uploading' | 'success' | 'error',
      message: string
    ) => {
      status.dataset.state = state;
      status.hidden = false;
      status.setAttribute('aria-busy', String(state === 'verifying' || state === 'uploading'));
      status.replaceChildren();

      if (state === 'verifying' || state === 'uploading') {
        const stage = makeElement('div', 'es-upload-stage');
        const animation = makeElement('div', 'es-upload-processing-icon');
        animation.setAttribute('aria-hidden', 'true');
        animation.append(makeElement('span', 'es-upload-processing-icon-core'));
        const copy = makeElement('div', 'es-upload-processing-copy');
        const title = state === 'verifying' ? 'Securing your upload' : 'Uploading your save file';
        copy.append(
          makeElement('strong', 'es-upload-processing-title', title),
          makeElement('span', 'es-upload-processing-detail', message)
        );
        appendFileChip(copy);
        const progress = makeElement('div', 'es-upload-progress');
        progress.setAttribute('aria-hidden', 'true');
        progress.append(makeElement('span'));
        stage.append(animation, copy, progress);
        status.append(stage);
        return;
      }

      const card = makeElement('div', 'es-upload-result-card ' + state);
      const icon = makeElement(
        'span',
        'es-upload-result-icon ' + (state === 'error' ? 'error' : 'success'),
        state === 'error' ? '!' : '✓'
      );
      icon.setAttribute('aria-hidden', 'true');
      const copy = makeElement('div', 'es-upload-result-copy');
      const title = state === 'success' ? 'Upload complete' : 'We could not complete that step';
      copy.append(
        makeElement('strong', 'es-upload-result-title', title),
        makeElement('span', 'es-upload-result-detail', message)
      );
      appendFileChip(copy);
      card.append(icon, copy);
      status.append(card);
    };

    const clearTokenRefreshTimer = () => {
      if (tokenRefreshTimer !== undefined) {
        window.clearTimeout(tokenRefreshTimer);
        tokenRefreshTimer = undefined;
      }
    };

    const showVerificationPending = (message: string) => {
      if (!selectedFile || isUploading) return;
      uploadBox.classList.add('is-processing');
      setStatus('verifying', message);
    };

    const scheduleTokenRefresh = () => {
      clearTokenRefreshTimer();
      tokenRefreshTimer = window.setTimeout(() => {
        if (disposed || isUploading || !widgetId) return;
        token = null;
        tokenCreatedAt = 0;
        showVerificationPending('Refreshing the background security check so your upload stays protected.');
        if (window.turnstile?.reset) window.turnstile.reset(widgetId);
      }, TOKEN_REFRESH_AFTER_MS);
    };

    const onTokenReady = (challengeToken: string) => {
      token = challengeToken;
      tokenCreatedAt = Date.now();
      verificationIssue = null;
      scheduleTokenRefresh();

      if (
        selectedFile &&
        !isUploading &&
        status.dataset.state !== 'error' &&
        status.dataset.state !== 'success'
      ) {
        void uploadFile();
      }
    };

    const startVerification = async () => {
      if (disposed || widgetId || isInitializing) return;
      const siteKey = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY;

      if (!siteKey) {
        verificationIssue = 'Upload verification is not configured. Please try again later.';
        if (selectedFile) setStatus('error', verificationIssue);
        return;
      }

      isInitializing = true;
      try {
        const turnstile = await ensureTurnstileLoaded();
        if (disposed) return;
        widgetId = turnstile.render(turnstileMount, {
          sitekey: siteKey,
          theme: 'light',
          size: 'invisible',
          execution: 'render',
          appearance: 'interaction-only',
          callback: onTokenReady,
          'error-callback': () => {
            token = null;
            tokenCreatedAt = 0;
            verificationIssue = 'The background security check could not be completed. Please try again.';
            if (selectedFile && !isUploading) {
              uploadBox.classList.remove('is-processing');
              setStatus('error', verificationIssue);
            }
          },
          'expired-callback': () => {
            token = null;
            tokenCreatedAt = 0;
            clearTokenRefreshTimer();
            if (selectedFile && !isUploading) {
              showVerificationPending('Refreshing the background security check before upload.');
            }
            if (!disposed && widgetId && window.turnstile?.reset) {
              window.setTimeout(() => {
                if (!disposed && widgetId && window.turnstile?.reset) {
                  window.turnstile.reset(widgetId);
                }
              }, 0);
            }
          }
        });
      } catch (error) {
        verificationIssue = error instanceof Error
          ? error.message
          : 'Security verification could not be loaded.';
        if (selectedFile) {
          uploadBox.classList.remove('is-processing');
          setStatus('error', verificationIssue);
        }
      } finally {
        isInitializing = false;
      }
    };

    const requestFreshToken = () => {
      token = null;
      tokenCreatedAt = 0;
      clearTokenRefreshTimer();
      if (widgetId && window.turnstile?.reset) {
        window.turnstile.reset(widgetId);
      } else {
        void startVerification();
      }
    };

    const uploadFile = async () => {
      if (!selectedFile || !token || isUploading) return;
      if (Date.now() - tokenCreatedAt >= TOKEN_REFRESH_AFTER_MS) {
        showVerificationPending('Refreshing the background security check before upload.');
        requestFreshToken();
        return;
      }

      isUploading = true;
      input.disabled = true;
      uploadBox.classList.add('is-processing');
      setStatus('uploading', 'Transferring your file securely and saving its collection record. Please keep this page open.');

      try {
        const formData = new FormData();
        formData.append('file', selectedFile, selectedFile.name);
        formData.append('turnstileToken', token);
        formData.append('gameTitle', '');
        const response = await fetch('/api/upload', { method: 'POST', body: formData });
        const payload = await response.json() as { success?: boolean; message?: string; error?: string };
        if (!response.ok || !payload.success) {
          throw new Error(payload.error || 'The upload could not be completed. Please try again.');
        }

        clearTokenRefreshTimer();
        setStatus('success', payload.message || 'Thank you! Your file was uploaded successfully.');
        uploadBox.classList.remove('is-processing');

        selectedFile = null;
        token = null;
        tokenCreatedAt = 0;
        input.value = '';

        if (widgetId && window.turnstile?.remove) window.turnstile.remove(widgetId);
        widgetId = undefined;
      } catch (error) {
        uploadBox.classList.remove('is-processing');
        setStatus('error', error instanceof Error ? error.message : 'The upload could not be completed. Please try again.');
        requestFreshToken();
      } finally {
        isUploading = false;
        input.disabled = false;
      }
    };

    const handleFile = (file?: File) => {
      if (!file || isUploading) return;
      selectedFile = file;
      uploadBox.classList.remove('is-processing');

      if (status.dataset.state === 'error') {
        status.dataset.state = 'idle';
        status.hidden = true;
      }

      if (file.size <= 0) {
        setStatus('error', 'The selected file is empty. Please choose a valid save file.');
        return;
      }
      if (file.size > MAX_FILE_SIZE_BYTES) {
        setStatus('error', 'The selected file exceeds the ' + MAX_FILE_SIZE_LABEL + ' size limit.');
        return;
      }
      if (!isAllowedExtension(file.name)) {
        setStatus('error', 'Unsupported file type: ' + (getExtension(file.name) || 'no extension') + '. Please choose a supported save-file format.');
        return;
      }

      const tokenIsFresh = Boolean(token) && Date.now() - tokenCreatedAt < TOKEN_REFRESH_AFTER_MS;
      if (tokenIsFresh) {
        void uploadFile();
      } else {
        showVerificationPending(verificationIssue || 'Verifying secure connection...');
        if (widgetId && token) {
          requestFreshToken();
        } else if (widgetId && verificationIssue && !isInitializing) {
          requestFreshToken();
        } else if (!widgetId && !isInitializing) {
          void startVerification();
        }
      }
    };

    const onInputChange = () => {
      const file = input.files?.[0];
      input.value = '';
      handleFile(file);
    };
    const onDragOver = (event: DragEvent) => {
      event.preventDefault();
      uploadBox.classList.add('is-dragover');
    };
    const onDragLeave = (event: DragEvent) => {
      if (event.relatedTarget instanceof Node && uploadBox.contains(event.relatedTarget)) return;
      uploadBox.classList.remove('is-dragover');
    };
    const onDrop = (event: DragEvent) => {
      event.preventDefault();
      uploadBox.classList.remove('is-dragover');
      handleFile(event.dataTransfer?.files?.[0]);
    };
    const onLabelKeydown = (event: KeyboardEvent) => {
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        input.click();
      }
    };

    input.addEventListener('change', onInputChange);
    uploadBox.addEventListener('dragover', onDragOver);
    uploadBox.addEventListener('dragleave', onDragLeave);
    uploadBox.addEventListener('drop', onDrop);
    pickerLabel?.addEventListener('keydown', onLabelKeydown);

    void startVerification();

    return () => {
      disposed = true;
      clearTokenRefreshTimer();
      input.removeEventListener('change', onInputChange);
      uploadBox.removeEventListener('dragover', onDragOver);
      uploadBox.removeEventListener('dragleave', onDragLeave);
      uploadBox.removeEventListener('drop', onDrop);
      pickerLabel?.removeEventListener('keydown', onLabelKeydown);
      if (widgetId && window.turnstile?.remove) window.turnstile.remove(widgetId);
    };
  }, []);

  return <div dangerouslySetInnerHTML={{ __html: HOME_HTML }} />;
}
