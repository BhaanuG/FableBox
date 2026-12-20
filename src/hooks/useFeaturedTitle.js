import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { nextHomeTitle } from "../utils/homeTitleCycle";

function loadPosterColor(src) {
  return new Promise((resolve) => {
    if (!src) return resolve("#302619");
    const image = new Image();
    image.crossOrigin = "anonymous";
    image.onload = async () => {
      try { await image.decode(); } catch { /* onload means image data is available */ }
      try {
        const canvas = document.createElement("canvas");
        canvas.width = canvas.height = 24;
        const context = canvas.getContext("2d", { willReadFrequently: true });
        context.drawImage(image, 0, 0, 24, 24);
        const pixels = context.getImageData(0, 0, 24, 24).data;
        const average = [0, 0, 0];
        let totalWeight = 0;
        for (let index = 0; index < pixels.length; index += 4) {
          const red = pixels[index];
          const green = pixels[index + 1];
          const blue = pixels[index + 2];
          const saturation = (Math.max(red, green, blue) - Math.min(red, green, blue)) / 255;
          const weight = 0.15 + saturation;
          average[0] += red * weight;
          average[1] += green * weight;
          average[2] += blue * weight;
          totalWeight += weight;
        }
        resolve(`rgb(${average.map((value) => Math.round(value / totalWeight)).join(", ")})`);
      } catch { resolve("#302619"); }
    };
    image.onerror = () => resolve("#302619");
    image.src = src;
  });
}

function preloadPoster(src) {
  if (!src) return Promise.resolve();
  const image = new Image();
  image.src = src;
  return image.decode().catch(() => {});
}

const colorSampleSource = (...sources) =>
  sources.find((source) => source?.startsWith("/api/media/posters/")) || sources.find(Boolean);

export default function useFeaturedTitle(titles, userId, cycle = "home", catalogLoading = false) {
  const [featured, setFeatured] = useState(null);
  const [color, setColor] = useState("#302619");
  const selected = useRef(false);
  const switching = useRef(false);
  const requestId = useRef(0);
  const latest = useRef(titles);
  latest.current = titles;
  const advance = useRef(null);

  advance.current = async (showImmediately = false) => {
    if (switching.current) return;
    switching.current = true;
    try {
      const next = nextHomeTitle(latest.current, userId, cycle);
      if (!next) return;
      const mobile = window.matchMedia("(max-width: 680px)").matches;
      const displayPoster = mobile
        ? next.portraitImage || next.portraitPosterRef || next.image || next.posterRef
        : next.image || next.posterRef;
      const colorPoster = mobile
        ? colorSampleSource(next.portraitPosterRef, next.posterRef, next.portraitImage, next.image)
        : colorSampleSource(next.posterRef, next.image);
      const request = ++requestId.current;
      if (showImmediately) setFeatured(next);
      const [nextColor] = await Promise.all([loadPosterColor(colorPoster), preloadPoster(displayPoster)]);
      if (request !== requestId.current) return;
      setFeatured(next);
      setColor(nextColor);
    } finally {
      switching.current = false;
    }
  };

  useLayoutEffect(() => {
    if (!catalogLoading && !selected.current && titles.length) {
      selected.current = true;
      void advance.current(true);
    }
  }, [catalogLoading, titles.length]);

  useEffect(() => {
    if (catalogLoading || !featured || titles.length < 2) return undefined;
    const timer = window.setInterval(() => {
      if (document.visibilityState === "visible") void advance.current();
    }, 7000);
    return () => window.clearInterval(timer);
  }, [catalogLoading, featured?.id, titles.length]);

  useEffect(() => () => {
    requestId.current += 1;
    switching.current = false;
    selected.current = false;
  }, []);

  return [featured, color];
}
