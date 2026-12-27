export default {
  poweredByHeader: false,
  outputFileTracingIncludes: {"/api/admin/documents": ["./public/branding/*.svg","./node_modules/@expo-google-fonts/*/{400Regular,700Bold}/*.ttf"],"/api/admin/document/*/*":["./public/branding/*.svg","./node_modules/@expo-google-fonts/*/{400Regular,700Bold}/*.ttf"]},
  experimental: {cpus: 2},
  async headers() {
    return [{ source: "/:path*", headers: [
      {key:"X-Content-Type-Options",value:"nosniff"},
      {key:"Referrer-Policy",value:"strict-origin-when-cross-origin"},
      {key:"Permissions-Policy",value:"camera=(), microphone=(), geolocation=()"},
      {key:"Content-Security-Policy",value:"base-uri 'self'; object-src 'none'; frame-ancestors 'self'; form-action 'self'"},
    ]}, {source:"/preview/:token",headers:[{key:"Referrer-Policy",value:"no-referrer"},{key:"Cache-Control",value:"private, no-store"},{key:"X-Robots-Tag",value:"noindex, nofollow"}]}];
  },
};
