import React, { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Rect } from 'react-native-svg';
import { CategoryId } from '@/domain/types';

export type PixelActivity = CategoryId | 'break' | 'idle';

interface PixelAvatarStageProps {
  activity: PixelActivity;
  equippedItems: readonly string[];
  isRunning?: boolean;
  size?: number;
}

interface PixelCell {
  x: number;
  y: number;
  w?: number;
  h?: number;
  fill: string;
  opacity?: number;
}

function getOutfitColors(equipped: readonly string[]): {
  primary: string;
  trim: string;
} {
  if (equipped.includes('outfit_cyber')) {
    return { primary: '#0EA5E9', trim: '#7DD3FC' };
  }
  if (equipped.includes('outfit_runner')) {
    return { primary: '#10B981', trim: '#6EE7B7' };
  }
  if (equipped.includes('outfit_mage')) {
    return { primary: '#7C3AED', trim: '#C4B5FD' };
  }
  return { primary: '#334155', trim: '#64748B' }; // Obsidian Hoodie default
}

export function PixelAvatarStage({
  activity,
  equippedItems,
  isRunning = false,
  size = 128,
}: PixelAvatarStageProps) {
  const [frame, setFrame] = useState<0 | 1>(0);

  useEffect(() => {
    const intervalMs = isRunning ? 450 : 850;
    const id = setInterval(() => {
      setFrame((f) => (f === 0 ? 1 : 0));
    }, intervalMs);
    return () => clearInterval(id);
  }, [isRunning]);

  const outfit = getOutfitColors(equippedItems);
  const bobY =
    activity === 'sport'
      ? frame === 1
        ? -1
        : 0
      : activity === 'sleep'
        ? 1
        : frame === 1 && isRunning
          ? 0
          : 0;

  const pixels: PixelCell[] = [];

  // 1. Backdrop pixels (24x24 coordinate grid)
  if (equippedItems.includes('bg_stars')) {
    pixels.push(
      { x: 2, y: 2, fill: '#E2E8F0', opacity: frame === 0 ? 0.9 : 0.4 },
      { x: 20, y: 3, fill: '#A78BFA', opacity: frame === 1 ? 0.95 : 0.4 },
      { x: 5, y: 6, fill: '#38BDF8', opacity: 0.7 },
      { x: 18, y: 7, fill: '#FDE68A', opacity: frame === 0 ? 0.85 : 0.35 },
      { x: 22, y: 11, fill: '#E2E8F0', opacity: 0.5 }
    );
  } else if (equippedItems.includes('bg_cyber_room')) {
    pixels.push(
      { x: 1, y: 15, w: 22, h: 1, fill: '#38BDF8', opacity: 0.28 },
      { x: 2, y: 6, w: 3, h: 9, fill: '#1E293B', opacity: 0.9 },
      { x: 3, y: 8, fill: '#38BDF8', opacity: 0.8 },
      { x: 19, y: 5, w: 3, h: 10, fill: '#1E293B', opacity: 0.9 },
      { x: 20, y: 7, fill: '#A78BFA', opacity: 0.8 },
      { x: 20, y: 10, fill: '#38BDF8', opacity: 0.7 }
    );
  }

  // Ground shadow
  pixels.push({ x: 6, y: 21, w: 12, h: 1, fill: '#000000', opacity: 0.42 });

  // 2. Character Sprite (centered around x=9..14, y=7..20)
  const headY = 7 + bobY;
  const bodyY = 13 + bobY;

  // Hair / Head outline
  pixels.push(
    { x: 9, y: headY, w: 6, h: 1, fill: '#1E293B' },
    { x: 8, y: headY + 1, w: 8, h: 2, fill: '#1E293B' },
    // Face skin
    { x: 9, y: headY + 2, w: 6, h: 4, fill: '#FDBA74' },
    { x: 10, y: headY + 2, w: 4, h: 1, fill: '#FED7AA' }
  );

  // Eyes (closed when sleeping, bright otherwise)
  if (activity === 'sleep') {
    pixels.push(
      { x: 10, y: headY + 4, w: 1, h: 1, fill: '#1E293B' },
      { x: 13, y: headY + 4, w: 1, h: 1, fill: '#1E293B' }
    );
  } else {
    pixels.push(
      { x: 10, y: headY + 3, w: 1, h: 2, fill: '#0F172A' },
      { x: 13, y: headY + 3, w: 1, h: 2, fill: '#0F172A' },
      { x: 10, y: headY + 3, w: 1, h: 1, fill: '#FFFFFF', opacity: 0.7 },
      { x: 13, y: headY + 3, w: 1, h: 1, fill: '#FFFFFF', opacity: 0.7 }
    );
  }

  // Headwear layer
  if (equippedItems.includes('hat_visor')) {
    pixels.push(
      { x: 9, y: headY + 3, w: 6, h: 2, fill: '#38BDF8', opacity: 0.9 },
      { x: 10, y: headY + 3, w: 2, h: 1, fill: '#E0F2FE' }
    );
  } else if (equippedItems.includes('hat_crown')) {
    pixels.push(
      { x: 9, y: headY - 2, w: 1, h: 2, fill: '#FBBF24' },
      { x: 11, y: headY - 2, w: 2, h: 2, fill: '#FDE047' },
      { x: 14, y: headY - 2, w: 1, h: 2, fill: '#FBBF24' },
      { x: 9, y: headY - 1, w: 6, h: 1, fill: '#F59E0B' }
    );
  } else if (equippedItems.includes('hat_headband')) {
    pixels.push(
      { x: 8, y: headY + 1, w: 8, h: 1, fill: '#34D399' },
      { x: 16, y: headY + 1 + frame, w: 2, h: 1, fill: '#10B981' }
    );
  } else if (equippedItems.includes('hat_starcap')) {
    pixels.push(
      { x: 8, y: headY - 1, w: 8, h: 2, fill: '#F59E0B' },
      { x: 11, y: headY - 2, w: 2, h: 1, fill: '#FEF08A' }
    );
  }

  // Torso / Outfit
  pixels.push(
    { x: 9, y: bodyY, w: 6, h: 5, fill: outfit.primary },
    { x: 11, y: bodyY + 1, w: 2, h: 3, fill: outfit.trim }
  );

  // Arms (animated based on activity)
  const leftArmY =
    activity === 'work'
      ? bodyY + 1 + frame
      : activity === 'sport'
        ? bodyY - frame
        : bodyY + 1;
  const rightArmY =
    activity === 'work'
      ? bodyY + 2 - frame
      : activity === 'sport'
        ? bodyY - (1 - frame)
        : bodyY + 1;

  pixels.push(
    { x: 7, y: leftArmY, w: 2, h: 3, fill: outfit.primary },
    { x: 7, y: leftArmY + 2, w: 2, h: 1, fill: '#FDBA74' },
    { x: 15, y: rightArmY, w: 2, h: 3, fill: outfit.primary },
    { x: 15, y: rightArmY + 2, w: 2, h: 1, fill: '#FDBA74' }
  );

  // Legs
  const leftLegY = activity === 'sport' && frame === 1 ? bodyY + 4 : bodyY + 5;
  const rightLegY = activity === 'sport' && frame === 0 ? bodyY + 4 : bodyY + 5;
  pixels.push(
    { x: 9, y: leftLegY, w: 2, h: 3, fill: '#1E293B' },
    { x: 13, y: rightLegY, w: 2, h: 3, fill: '#1E293B' }
  );

  // 3. Contextual Activity Mini-Props
  if (activity === 'work') {
    // Desk & glowing cyan monitor
    pixels.push(
      { x: 4, y: 17, w: 16, h: 1, fill: '#475569' },
      { x: 16, y: 12, w: 5, h: 4, fill: '#0F172A' },
      { x: 17, y: 13, w: 3, h: 2, fill: '#38BDF8', opacity: frame === 0 ? 0.95 : 0.65 },
      { x: 18, y: 16, w: 1, h: 1, fill: '#64748B' }
    );
  } else if (activity === 'sport') {
    // Emerald dumbbells & energy sparks
    pixels.push(
      { x: 5, y: leftArmY + 1, w: 2, h: 2, fill: '#34D399' },
      { x: 17, y: rightArmY + 1, w: 2, h: 2, fill: '#34D399' },
      { x: 18, y: 4 + frame, w: 1, h: 2, fill: '#6EE7B7' },
      { x: 5, y: 5 - frame, w: 1, h: 2, fill: '#34D399' }
    );
  } else if (activity === 'learning') {
    // Floating lavender open tome & sparkle
    pixels.push(
      { x: 17, y: 11 + frame, w: 4, h: 3, fill: '#A78BFA' },
      { x: 18, y: 12 + frame, w: 2, h: 1, fill: '#F8FAFC' },
      { x: 19, y: 8 - frame, w: 1, h: 1, fill: '#DDD6FE' },
      { x: 6, y: 9 + frame, w: 1, h: 1, fill: '#A78BFA' }
    );
  } else if (activity === 'chores') {
    // Golden sparkles & tidy crate
    pixels.push(
      { x: 18, y: 16, w: 3, h: 4, fill: '#F59E0B' },
      { x: 19, y: 17, w: 1, h: 1, fill: '#FEF08A' },
      { x: 6, y: 7 + frame, w: 1, h: 1, fill: '#FBBF24' },
      { x: 18, y: 7 - frame, w: 2, h: 1, fill: '#FDE047' }
    );
  } else if (activity === 'personal') {
    // Floating pixel heart
    pixels.push(
      { x: 18, y: 9 - frame, w: 1, h: 1, fill: '#F472B6' },
      { x: 20, y: 9 - frame, w: 1, h: 1, fill: '#F472B6' },
      { x: 18, y: 10 - frame, w: 3, h: 1, fill: '#F472B6' },
      { x: 19, y: 11 - frame, w: 1, h: 1, fill: '#F472B6' }
    );
  } else if (activity === 'fun') {
    // Violet mana crystal/spark
    pixels.push(
      { x: 18, y: 13 + frame, w: 2, h: 3, fill: '#C084FC' },
      { x: 19, y: 12 + frame, w: 1, h: 1, fill: '#F3E8FF' }
    );
  } else if (activity === 'sleep') {
    // Indigo moon & animated Z
    pixels.push(
      { x: 18, y: 3, w: 2, h: 3, fill: '#818CF8' },
      { x: 19, y: 4, w: 1, h: 1, fill: '#0B0E14' },
      { x: 16 + frame, y: 6 - frame, w: 2, h: 1, fill: '#A5B4FC' }
    );
  } else if (activity === 'break') {
    // Cozy flickering campfire + steaming coffee mug!
    pixels.push(
      { x: 17, y: 19, w: 4, h: 1, fill: '#78350F' },
      { x: 18, y: 17, w: 2, h: 2, fill: '#F97316' },
      { x: 18 + frame, y: 16, w: 1, h: 1, fill: '#FDE047' },
      { x: 4, y: 16, w: 3, h: 3, fill: '#E2E8F0' },
      { x: 5, y: 14 - frame, w: 1, h: 1, fill: '#CBD5E1', opacity: 0.7 }
    );
  }

  // 4. Companion Layer (bottom-left pixel pet/item)
  if (equippedItems.includes('pet_cat')) {
    pixels.push(
      { x: 2, y: 17, w: 1, h: 1, fill: '#F472B6' },
      { x: 4, y: 17, w: 1, h: 1, fill: '#F472B6' },
      { x: 2, y: 18, w: 3, h: 3, fill: '#F9A8D4' },
      { x: 3, y: 19, w: 1, h: 1, fill: '#0F172A' },
      { x: 1, y: 19 - frame, w: 1, h: 1, fill: '#F472B6' }
    );
  } else if (equippedItems.includes('pet_bonsai')) {
    pixels.push(
      { x: 2, y: 19, w: 3, h: 2, fill: '#92400E' },
      { x: 3, y: 17, w: 1, h: 2, fill: '#78350F' },
      { x: 1, y: 15, w: 4, h: 2, fill: '#34D399' },
      { x: 2, y: 14, w: 2, h: 1, fill: '#6EE7B7' }
    );
  } else if (equippedItems.includes('pet_bot')) {
    const botY = 9 + frame;
    pixels.push(
      { x: 2, y: botY, w: 4, h: 3, fill: '#A78BFA' },
      { x: 3, y: botY + 1, w: 2, h: 1, fill: '#38BDF8' },
      { x: 3, y: botY - 1, w: 1, h: 1, fill: '#F8FAFC' }
    );
  }

  return (
    <View style={[styles.container, { width: size, height: size }]}>
      <Svg width={size} height={size} viewBox="0 0 24 24">
        {pixels.map((p, idx) => (
          <Rect
            key={idx}
            x={p.x}
            y={p.y}
            width={p.w ?? 1}
            height={p.h ?? 1}
            fill={p.fill}
            opacity={p.opacity ?? 1}
          />
        ))}
      </Svg>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
  },
});
