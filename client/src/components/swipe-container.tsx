import { ReactNode, useRef, useState, useEffect } from "react";
import { motion, useMotionValue, useTransform, PanInfo } from "framer-motion";

interface SwipeContainerProps {
  children: ReactNode[];
  className?: string;
}

export function SwipeContainer({ children, className = "" }: SwipeContainerProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [itemWidth, setItemWidth] = useState(0);
  const x = useMotionValue(0);

  useEffect(() => {
    const updateItemWidth = () => {
      if (containerRef.current) {
        const containerWidth = containerRef.current.offsetWidth;
        setItemWidth(containerWidth * 0.8); // 80% of container width with some margin
      }
    };

    updateItemWidth();
    window.addEventListener("resize", updateItemWidth);
    return () => window.removeEventListener("resize", updateItemWidth);
  }, []);

  const handleDragEnd = (event: MouseEvent | TouchEvent | PointerEvent, info: PanInfo) => {
    const offset = info.offset.x;
    const velocity = info.velocity.x;
    const swipeThreshold = itemWidth / 3;

    let newIndex = currentIndex;

    if (offset > swipeThreshold || velocity > 500) {
      newIndex = Math.max(0, currentIndex - 1);
    } else if (offset < -swipeThreshold || velocity < -500) {
      newIndex = Math.min(children.length - 1, currentIndex + 1);
    }

    setCurrentIndex(newIndex);
    x.set(-newIndex * itemWidth);
  };

  const translateX = useTransform(x, (value) => value);

  return (
    <div ref={containerRef} className={`overflow-hidden ${className}`}>
      <motion.div
        className="flex"
        style={{ x: translateX }}
        drag="x"
        dragConstraints={{ left: -(children.length - 1) * itemWidth, right: 0 }}
        dragElastic={0.1}
        onDragEnd={handleDragEnd}
        animate={{ x: -currentIndex * itemWidth }}
        transition={{ type: "spring", stiffness: 300, damping: 30 }}
      >
        {children.map((child, index) => (
          <div
            key={index}
            className="flex-shrink-0 px-2"
            style={{ width: itemWidth }}
          >
            {child}
          </div>
        ))}
      </motion.div>
      
      {/* Indicator dots */}
      <div className="flex justify-center mt-4 space-x-2">
        {children.map((_, index) => (
          <button
            key={index}
            className={`w-2 h-2 rounded-full transition-colors ${
              index === currentIndex
                ? "bg-racing-blue dark:bg-blue-400"
                : "bg-gray-300 dark:bg-gray-600"
            }`}
            onClick={() => {
              setCurrentIndex(index);
              x.set(-index * itemWidth);
            }}
          />
        ))}
      </div>
    </div>
  );
}
