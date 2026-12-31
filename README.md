# Private weekend portal

Static GitHub Pages website. The source code is public by design; all trip details and identifying images are in an authenticated encrypted payload, itinerary.enc.json. Never commit plaintext itinerary data, private images, a passphrase, or a decryption key to this repository, even temporarily.

Open the website over HTTPS and enter the shared passphrase provided separately by the organiser. Data is decrypted on the device using the browser's Web Crypto API. The passphrase derives an AES-256-GCM key with PBKDF2-HMAC-SHA256 (600,000 iterations) and a random salt. Plaintext and keys are not stored in site storage. Lock or reload to clear the page. A cryptographic nonce is randomly generated per encrypted export.

To change the plan, open the editor, unlock, make changes, and download an updated itinerary.enc.json. Upload the replacement to this repository; only the owner can publish to the protected default branch. Do not commit any decrypted export. No third-party scripts are loaded. Map requests send the chosen location to the relevant map service only if explicitly opened. The interactive map uses Google. Private photo surprises and captions are stored inside the encrypted itinerary; never add plaintext photos to the public repository.

Encryption protects data from people who lack the passphrase but does not prevent an authorised reader from copying or sharing it. An attacker can copy the encrypted payload and attempt offline guesses, so use a long randomly generated passphrase, not a reused password. If someone obtains the passphrase, previously downloaded ciphertext can still be decrypted even if a new passphrase is used for later versions.

The private source repository must remain private because its history contains unencrypted data.
