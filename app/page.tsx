import Image from "next/image";
import VoteGallery from "./components/VoteGallery";

export default function Home() {
  return (
    <div className="min-h-screen">
      <main className="site-container">
        <section id="vote-gallery">
          <VoteGallery />
        </section>
      </main>
    </div>
  );
}
