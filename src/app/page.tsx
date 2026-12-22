import { Game } from "@/components/game";
import { TOPICS } from "@/lib/topics";

export default function Home() {
  return (
    <>
      <header className="site-header">
        <div className="site-header-inner">
          <div className="wordmark"><span aria-hidden="true">?</span>Sure?</div>
          <span className="header-label mono">A confidence quiz</span>
        </div>
      </header>
      <Game topics={TOPICS.map(({ id, title, subject }) => ({ id, title, subject }))} />
    </>
  );
}

