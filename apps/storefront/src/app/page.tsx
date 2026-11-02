'use client';

import React from 'react';
import { ThemeSectionRenderer } from '@/components/ThemeSectionRenderer';
import { useStore } from '@/lib/store-context';

export default function StorefrontHomePage() {
  const { activeTheme } = useStore();

  return <ThemeSectionRenderer sections={activeTheme.sections} />;
}
