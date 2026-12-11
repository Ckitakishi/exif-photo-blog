'use client';

import dynamic from 'next/dynamic';

const PlaceMap = dynamic(() => import('./PlaceMap'), { ssr: false });

export default PlaceMap;
