"use client";

import type { ReactNode } from "react";
import { motion, type HTMLMotionProps } from "motion/react";

/** Smooth editorial deceleration curve for cinematic reveals. */
export const CINEMATIC_EASE = [0.22, 1, 0.36, 1] as const;

/** Shared viewport config so elements re-animate smoothly on every scroll pass. */
export const SCROLL_VIEWPORT = { once: false, amount: 0.18 } as const;

type RevealDirection = "up" | "down" | "left" | "right" | "none";

interface RevealProps extends Omit<HTMLMotionProps<"div">, "initial" | "whileInView" | "viewport" | "transition"> {
  children: ReactNode;
  direction?: RevealDirection;
  distance?: number;
  delay?: number;
  duration?: number;
  scale?: number;
  amount?: number;
}

const DIRECTION_OFFSETS: Record<RevealDirection, { x: number; y: number }> = {
  up: { x: 0, y: 1 },
  down: { x: 0, y: -1 },
  left: { x: 1, y: 0 },
  right: { x: -1, y: 0 },
  none: { x: 0, y: 0 },
};

/**
 * Reusable scroll-triggered reveal wrapper using Motion's `whileInView`
 * with `once: false` so elements animate in gracefully on scroll.
 */
export function Reveal({
  children,
  direction = "up",
  distance = 22,
  delay = 0,
  duration = 0.6,
  scale = 0.985,
  amount = SCROLL_VIEWPORT.amount,
  ...rest
}: RevealProps) {
  const offset = DIRECTION_OFFSETS[direction];

  return (
    <motion.div
      initial={{
        opacity: 0,
        x: offset.x * distance,
        y: offset.y * distance,
        scale,
      }}
      whileInView={{
        opacity: 1,
        x: 0,
        y: 0,
        scale: 1,
      }}
      viewport={{ once: false, amount }}
      transition={{
        duration,
        delay,
        ease: CINEMATIC_EASE,
      }}
      {...rest}
    >
      {children}
    </motion.div>
  );
}
