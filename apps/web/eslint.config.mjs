import next from "eslint-config-next/core-web-vitals";
const config = [
  ...next,
  {
    ignores: [
      ".next/**",
      "out/**",
      "public/vendor/**",
      "next-env.d.ts",
      "test-results/**",
    ],
  },
];
export default config;
