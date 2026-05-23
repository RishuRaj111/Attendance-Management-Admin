// src/components/DateRangeFilter.jsx
import React, { useState } from 'react';
import { Box, Button, Stack, TextField, Paper } from '@mui/material';
import { format, subDays, startOfYear } from 'date-fns';

const DateRangeFilter = ({ onDateRangeChange }) => {
  const today = new Date();
  const [startDate, setStartDate] = useState(format(subDays(today, 30), 'yyyy-MM-dd'));
  const [endDate, setEndDate] = useState(format(today, 'yyyy-MM-dd'));
  const [activeButton, setActiveButton] = useState('last30');

  const quickRanges = {
    last7: () => ({
      start: format(subDays(today, 7), 'yyyy-MM-dd'),
      end: format(today, 'yyyy-MM-dd'),
    }),
    last30: () => ({
      start: format(subDays(today, 30), 'yyyy-MM-dd'),
      end: format(today, 'yyyy-MM-dd'),
    }),
    last90: () => ({
      start: format(subDays(today, 90), 'yyyy-MM-dd'),
      end: format(today, 'yyyy-MM-dd'),
    }),
    ytd: () => ({
      start: format(startOfYear(today), 'yyyy-MM-dd'),
      end: format(today, 'yyyy-MM-dd'),
    }),
  };

  const handleQuickRange = (range) => {
    const { start, end } = quickRanges[range]();
    setStartDate(start);
    setEndDate(end);
    setActiveButton(range);
    onDateRangeChange({ startDate: start, endDate: end });
  };

  const handleCustom = () => {
    setActiveButton('custom');
    onDateRangeChange({ startDate, endDate });
  };

  const handleStartDateChange = (e) => {
    const newStart = e.target.value;
    setStartDate(newStart);
    setActiveButton('custom');
  };

  const handleEndDateChange = (e) => {
    const newEnd = e.target.value;
    setEndDate(newEnd);
    setActiveButton('custom');
  };

  const handleApplyCustom = () => {
    onDateRangeChange({ startDate, endDate });
  };

  return (
    <Paper sx={{ p: 3, mb: 3 }}>
      <Stack spacing={2}>
        <Stack direction="row" spacing={1.5} sx={{ flexWrap: 'wrap' }}>
          <Button
            variant={activeButton === 'last7' ? 'contained' : 'outlined'}
            size="small"
            onClick={() => handleQuickRange('last7')}
          >
            Last 7 Days
          </Button>
          <Button
            variant={activeButton === 'last30' ? 'contained' : 'outlined'}
            size="small"
            onClick={() => handleQuickRange('last30')}
          >
            Last 30 Days
          </Button>
          <Button
            variant={activeButton === 'last90' ? 'contained' : 'outlined'}
            size="small"
            onClick={() => handleQuickRange('last90')}
          >
            Last 90 Days
          </Button>
          <Button
            variant={activeButton === 'ytd' ? 'contained' : 'outlined'}
            size="small"
            onClick={() => handleQuickRange('ytd')}
          >
            Year to Date
          </Button>
        </Stack>

        <Box sx={{ borderTop: '1px solid #eee', pt: 2 }}>
          <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} alignItems="flex-end">
            <TextField
              label="Start Date"
              type="date"
              value={startDate}
              onChange={handleStartDateChange}
              InputLabelProps={{ shrink: true }}
              size="small"
            />
            <TextField
              label="End Date"
              type="date"
              value={endDate}
              onChange={handleEndDateChange}
              InputLabelProps={{ shrink: true }}
              size="small"
            />
            <Button
              variant={activeButton === 'custom' ? 'contained' : 'outlined'}
              onClick={handleApplyCustom}
              size="small"
            >
              Apply
            </Button>
          </Stack>
        </Box>
      </Stack>
    </Paper>
  );
};

export default DateRangeFilter;
