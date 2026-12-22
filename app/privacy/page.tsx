import { TermsDocument } from "@/components/TermsDocument";

export const metadata = {
  title: "利用規約・プライバシーポリシー | Perfect Muscle",
};

export default function PrivacyPolicyPage() {
  return (
    <div className="home">
      <header className="banner">Perfect Muscle</header>
      <main
        style={{
          flex: 1,
          display: "flex",
          justifyContent: "center",
          padding: "3rem 1.5rem",
        }}
      >
        <TermsDocument />
      </main>
    </div>
  );
}
