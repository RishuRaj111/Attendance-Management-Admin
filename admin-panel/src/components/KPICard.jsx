// src/components/KPICard.jsx
import React from 'react';
import { Paper, Box, Typography, Stack } from '@mui/material';
import TrendingUpIcon from '@mui/icons-material/TrendingUp';
import TrendingDownIcon from '@mui/icons-material/TrendingDown';

const KPICard = ({
  label,
  value,
  unit = '',
  trendValue = null,
  trendType = 'up', // 'up' or 'down'
  icon: Icon = null,
  color = 'primary',
}) => {
  const getColorValue = () => {
    if (color === 'success') return '#4caf50';
    if (color === 'error') return '#f44336';
    if (color === 'warning') return '#ff9800';
    if (color === 'info') return '#2196f3';
    return '#1976d2';
  };

  const isTrendPositive = trendType === 'up';
  const trendColor = isTrendPositive ? '#4caf50' : '#f44336';

  return (
    <Paper sx={{ p: 3, borderRadius: 2, boxShadow: 1, height: '100%' }}>
      <Stack spacing={2}>
        {/* Header with icon and label */}
        <Stack direction="row" justifyContent="space-between" alignItems="flex-start">
          <Typography variant="subtitle2" sx={{ color: '#666', fontWeight: 500 }}>
            {label}
          </Typography>
          {Icon && (
            <Box
              sx={{
                p: 1.5,
                borderRadius: 1.5,
                backgroundColor: `${getColorValue()}20`,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Icon sx={{ color: getColorValue(), fontSize: 24 }} />
            </Box>
          )}
        </Stack>

        {/* Value */}
        <Box>
          <Typography
            variant="h4"
            sx={{
              fontWeight: 700,
              color: '#000',
            }}
          >
            {value}
            {unit && (
              <Typography
                component="span"
                variant="body1"
                sx={{ ml: 0.5, color: '#666' }}
              >
                {unit}
              </Typography>
            )}
          </Typography>
        </Box>

        {/* Trend indicator */}
        {trendValue !== null && (
          <Stack direction="row" alignItems="center" spacing={1}>
            {isTrendPositive ? (
              <TrendingUpIcon sx={{ fontSize: 18, color: trendColor }} />
            ) : (
              <TrendingDownIcon sx={{ fontSize: 18, color: trendColor }} />
            )}
            <Typography
              variant="body2"
              sx={{
                color: trendColor,
                fontWeight: 600,
              }}
            >
              {Math.abs(trendValue)}% {isTrendPositive ? 'up' : 'down'}
            </Typography>
          </Stack>
        )}
      </Stack>
    </Paper>
  );
};

export default KPICard;
