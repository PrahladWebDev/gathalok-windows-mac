import React from 'react';
import { View } from '../ui/primitives';
import Screen from '../ui/Screen';
import MagicalTitle from '../ui/MagicalTitle';
import Flag from '../ui/Flag';
import { SkeletonGrid } from '../ui/Skeleton';
import ErrorState from '../ui/ErrorState';
import { useTheme } from '../context/ThemeContext';
import { useNavigation } from '../router/navAdapter';
import useFocusedFetch from '../hooks/useFocusedFetch';
import api from '../api/client';
import { COUNTRIES, getCountryColor } from '../data/countries';
import { getRealmImage } from '../data/realmImages';

// Tile-grid "map" instead of a literal geographic map — every country as a
// photo tile (landmark picture, flag, name, live story count). No mapping
// library or API key needed.
export default function MapPage() {
  const theme = useTheme();
  const navigation = useNavigation();
  const { data: counts, status, refreshing, refresh, reload } = useFocusedFetch(
    () => api.get('/countries/stats').then((r) => {
      const map = {};
      (r.data.data || []).forEach((row) => { map[row._id] = row.storyCount; });
      return map;
    }),
    []
  );

  const sorted = [...COUNTRIES].sort((a, b) => ((counts || {})[b.name] || 0) - ((counts || {})[a.name] || 0));

  return (
    <Screen titleNode={<MagicalTitle title="Realms" subtitle="Every region GathaLok has reached" />} refreshing={refreshing} onRefresh={refresh}>
      {status === 'loading' ? (
        <SkeletonGrid count={10} />
      ) : status === 'error' ? (
        <ErrorState onRetry={reload} />
      ) : (
        <View style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))', gap: 14 }}>
          {sorted.map((item) => {
            const count = counts[item.name] || 0;
            const color = getCountryColor(item.name);
            const photo = getRealmImage(item.name);
            const fill = { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 };
            return (
              <button
                key={item.name}
                type="button"
                className="gk-touchable"
                onClick={() => navigation.navigate('CountryDetail', { countryName: item.name })}
                aria-label={`${item.name}, ${count} ${count === 1 ? 'tale' : 'tales'}`}
                style={{
                  position: 'relative', height: 170, padding: 0, overflow: 'hidden', cursor: 'pointer',
                  borderRadius: theme.radius.lg, boxSizing: 'border-box', textAlign: 'left', font: 'inherit', color: '#fff',
                  border: `${theme.border.width}px solid ${theme.uiStyle === 'elevated' ? theme.colors.border : theme.colors.text}`,
                  boxShadow: theme.shadow.card,
                  background: `linear-gradient(135deg, ${color}, #000)`, // fallback when a country has no photo
                }}
              >
                {photo ? <img src={photo} alt="" loading="lazy" draggable={false} style={{ ...fill, width: '100%', height: '100%', objectFit: 'cover' }} /> : null}
                {/* dark fade so the text stays readable on any photo */}
                <div style={{ ...fill, background: 'linear-gradient(to bottom, rgba(0,0,0,0.05), rgba(0,0,0,0.25) 55%, rgba(0,0,0,0.8))' }} />
                <div style={{ ...fill, padding: 12, display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
                  <span style={{ alignSelf: 'flex-start', background: 'rgba(0,0,0,0.45)', borderRadius: 999, padding: '3px 10px', fontSize: 12, fontWeight: 600, color: '#fff' }}>
                    {count ? `${count} ${count === 1 ? 'tale' : 'tales'}` : 'No tales yet'}
                  </span>
                  <div style={{ display: 'flex', flexDirection: 'row', alignItems: 'center', gap: 8, minWidth: 0 }}>
                    <Flag code={item.code} size={28} />
                    <span style={{ ...theme.typography.h4, color: '#fff', flex: 1, minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', textShadow: '0 1px 4px rgba(0,0,0,0.6)' }}>
                      {item.name}
                    </span>
                  </div>
                </div>
              </button>
            );
          })}
        </View>
      )}
    </Screen>
  );
}
