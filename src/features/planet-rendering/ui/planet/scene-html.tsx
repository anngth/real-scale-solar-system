"use client";

import { type ComponentProps } from "react";
import { Html } from "@react-three/drei";
import { useThree } from "@react-three/fiber";

/**
 * drei `<Html>` that mounts only once R3F has connected its pointer events.
 *
 * `<Html>` appends its element to `events.connected` (falling back to the
 * canvas parent) and recreates its React root whenever that target changes.
 * A label mounted before the events connect (the Sun's, on first render) would
 * see the target change, end up with two roots on one element, and throw
 * "removeChild: The node to be removed is not a child of this node" when it
 * later unmounts. Waiting for the connection keeps the target fixed.
 */
export function SceneHtml(props: ComponentProps<typeof Html>) {
  const connected = useThree((state) => state.events.connected);
  if (!connected) return null;
  return <Html {...props} />;
}
