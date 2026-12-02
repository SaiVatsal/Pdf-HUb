# Security

The web app processes user-selected files locally. Its service worker caches only the resources enumerated at build time. Document files and generated download URLs are never added to that cache. Use HTTPS, keep dependency locks current and test scanner and parser updates with synthetic files. Report suspected security issues privately to the repository owner.
