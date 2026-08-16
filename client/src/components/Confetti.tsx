import { AnimatePresence, motion } from "framer-motion";

/** Lightweight confetti burst for successful checkout moments. */
export function Confetti({ show }: { show: boolean }) {
  const colors = ["#C6A86A", "#D9C08C", "#A8894E", "#E7D6AE", "#8C6F3F", "#F2E7CD"];
  const pieces = Array.from({ length: 48 });
  return (
    <AnimatePresence>
      {show && (
        <div className="pointer-events-none fixed inset-0 z-[90] overflow-hidden">
          {pieces.map((_, i) => {
            const x = Math.random() * 100;
            const delay = Math.random() * 0.6;
            const rotate = (Math.random() - 0.5) * 720;
            const drift = (Math.random() - 0.5) * 200;
            return (
              <motion.div
                key={i}
                initial={{ opacity: 1, y: -20, x: `${x}vw` }}
                animate={{
                  opacity: [1, 1, 0],
                  y: ["-5vh", "110vh"],
                  x: `${x + drift}vw`,
                  rotate,
                }}
                transition={{ duration: 2.2 + Math.random(), delay, ease: "easeIn" }}
                style={{
                  position: "absolute",
                  top: 0,
                  width: 8 + Math.random() * 6,
                  height: 10 + Math.random() * 6,
                  borderRadius: 2,
                  background: colors[i % colors.length],
                }}
              />
            );
          })}
        </div>
      )}
    </AnimatePresence>
  );
}
