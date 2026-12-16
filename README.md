# মধু কানন (Madhu Kanan) — Storefront, ERP Dashboard & WordPress Theme

সুন্দরবনের খাঁটি মধুর সম্পূর্ণ বাংলা ই-কমার্স স্টোরফ্রন্ট, **bKash / Nagad / Rocket ও ক্যাশ অন ডেলিভারি (COD)** অর্ডার সিস্টেম, **Firebase Firestore Order & Finance ERP অ্যাডমিন ড্যাশবোর্ড** (`#admin`), এবং রেডি **WordPress Theme (`.zip`)**।

## GitHub Pages লাইভ সেটআপ (`main` ব্রাঞ্চ → `/ (root)`)

এই রিপোজিটরির রুটে সরাসরি কম্পাইল করা স্ট্যাটিক ফাইল (`index.html`, `404.html`, `.nojekyll`, `assets/`, `src/assets/`, `madhu-kanan-erp-theme.zip`) প্রস্তুত রাখা আছে:

1. রিপোজিটরি **Public** রাখুন।
2. GitHub-এ **Settings → Pages → Build and deployment** এ যান।
3. **Source:** `Deploy from a branch` সিলেক্ট করুন।
4. **Branch:** `main` এবং **Folder:** `/ (root)` সিলেক্ট করে **Save** দিন।
5. ১–২ মিনিট অপেক্ষা করলে আপনার সাইট `https://<username>.github.io/<repo-name>/` ঠিকানায় লাইভ হয়ে যাবে।

## প্রধান ফিচারসমূহ
- **পাবলিক স্টোরফ্রন্ট (`/`)**: প্যাকেজ সিলেকশন, ক্যাশ অন ডেলিভারি এবং **bKash / Nagad / Rocket** পেমেন্ট + ট্রানজেকশন আইডি সাবমিশন সরাসরি Firestore ব্যাকএন্ডে সেভ হয়।
- **অ্যাডমিন ERP প্যানেল (`/#admin`)**: অর্ডার ম্যানেজমেন্ট, পেমেন্ট ভেরিফিকেশন, কুরিয়ার ট্র্যাকিং, আয়-ব্যয় ও লাভ-ক্ষতি রিপোর্ট।
- **WordPress Theme (`./madhu-kanan-erp-theme.zip`)**: হেডার ও ফুটার থেকে সরাসরি ডাউনলোড করে WordPress → Appearance → Themes → Add New → Upload Theme দিয়ে ইনস্টল করা যাবে।

## লোকাল ডেভেলপমেন্ট
```bash
npm install --legacy-peer-deps
npm run dev
npm run build
```
