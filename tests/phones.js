// Playwright runs the newest browser engines on a computer, so features that real phones lack are
// removed here before any page script runs. Each function runs inside the page.

/** An iPhone, without what Safari gained after 16.4. For older ones see old-iphones.spec.js. */
function iphone() {
  const drop = (o, ...names) => { for (const n of names) if (o) delete o[n]; };
  // iPhones have no fullscreen API for ordinary elements, no vibration, and no user agent data.
  drop(Element.prototype, 'requestFullscreen', 'webkitRequestFullscreen', 'webkitRequestFullScreen');
  drop(Document.prototype, 'exitFullscreen', 'fullscreenElement', 'fullscreenEnabled', 'webkitExitFullscreen', 'webkitFullscreenElement');
  drop(Navigator.prototype, 'vibrate', 'userAgentData', 'userActivation');
  // Added to Safari after 16.4.
  drop(Object, 'groupBy'); drop(Map, 'groupBy'); drop(Array, 'fromAsync'); drop(URL, 'canParse', 'parse');
  drop(Promise, 'withResolvers', 'try'); drop(RegExp, 'escape'); drop(Document.prototype, 'startViewTransition');
  drop(Set.prototype, 'union', 'intersection', 'difference', 'symmetricDifference', 'isSubsetOf', 'isSupersetOf', 'isDisjointFrom');
  drop(Uint8Array, 'fromBase64', 'fromHex'); drop(Uint8Array.prototype, 'toBase64', 'toHex');
  drop(HTMLElement.prototype, 'showPopover', 'hidePopover', 'togglePopover'); drop(window, 'requestIdleCallback', 'cancelIdleCallback');
  const iterator = Object.getPrototypeOf(Object.getPrototypeOf([][Symbol.iterator]()));
  drop(iterator, 'map', 'filter', 'take', 'drop', 'flatMap', 'reduce', 'toArray', 'forEach', 'some', 'every', 'find');
}

/** Browsers inside apps such as Facebook and Instagram: no voices, microphone, sharing or notifications. */
function inApp() {
  for (const n of ['speechSynthesis', 'SpeechSynthesisUtterance', 'SpeechRecognition', 'webkitSpeechRecognition', 'Notification', 'MediaRecorder']) {
    delete window[n]; delete Window.prototype[n];
  }
  for (const n of ['share', 'canShare', 'mediaDevices', 'clipboard', 'wakeLock', 'serviceWorker', 'storage']) delete Navigator.prototype[n];
}

/** Cookies and site data turned off: touching storage throws. */
function blocked() {
  const refuse = { configurable: true, get() { throw new DOMException('The operation is insecure.', 'SecurityError'); } };
  Object.defineProperty(window, 'localStorage', refuse); Object.defineProperty(window, 'sessionStorage', refuse);
}

export const PHONES = { iphone: [iphone], android: [], inApp: [inApp], blocked: [iphone, blocked] };
