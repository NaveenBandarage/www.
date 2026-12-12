import { m } from "framer-motion";
import Footer from "../Footer";
import Wordmark from "../Footer/Wordmark";
import useFooterLift from "../Footer/useFooterLift";
import styles from "../Footer/footer.module.css";
import { ReactNode } from "react";

interface MainProps {
  children: ReactNode;
  centered?: boolean;
}

export function Main({ children, centered = false }: MainProps) {
  const { transform, letterProgress, reveal } = useFooterLift();
  return (
    <div className={styles.stage}>
      <m.div
        style={{ transform }}
        className={`${styles.sheet} ${centered ? "sm:flex sm:flex-col sm:justify-center" : ""}`}
      >
        <main className="m:px-0 flex justify-center px-6 pt-24 lg:pt-12">
          <article className="w-full max-w-main grow">{children}</article>
        </main>
        <Footer />
        <Wordmark letterProgress={letterProgress} containerRef={reveal} />
      </m.div>
    </div>
  );
}
