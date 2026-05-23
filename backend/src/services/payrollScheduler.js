'use strict';

const { runPayrollBatch } = require('../controllers/payrollController');
const MAX_TIMEOUT = 0x7fffffff;

const getNextRun = () => {
  const day = Number(process.env.PAYROLL_CRON_DAY || 1);
  const hour = Number(process.env.PAYROLL_CRON_HOUR || 0);
  const minute = Number(process.env.PAYROLL_CRON_MINUTE || 5);
  const now = new Date();

  let next = new Date(now.getFullYear(), now.getMonth(), day, hour, minute, 0, 0);
  if (next <= now) {
    next = new Date(now.getFullYear(), now.getMonth() + 1, day, hour, minute, 0, 0);
  }
  return next;
};

const getPreviousMonthTarget = () => {
  const now = new Date();
  const previous = new Date(now.getFullYear(), now.getMonth() - 1, 1);
  return {
    month: previous.getMonth() + 1,
    year: previous.getFullYear(),
  };
};

const schedulePayrollRun = () => {
  if (String(process.env.PAYROLL_AUTORUN_DISABLED || 'false').toLowerCase() === 'true') {
    console.log('[PayrollScheduler] Automatic payroll run is disabled.');
    return null;
  }

  const runAt = getNextRun();
  const delay = Math.max(1000, runAt.getTime() - Date.now());
  console.log(`[PayrollScheduler] Next automatic payroll run at ${runAt.toISOString()}`);

  const timer = setTimeout(async () => {
    if (delay > MAX_TIMEOUT) {
      schedulePayrollRun();
      return;
    }

    try {
      const target = getPreviousMonthTarget();
      console.log(`[PayrollScheduler] Running automatic payroll for ${target.month}/${target.year}`);
      const result = await runPayrollBatch({
        month: target.month,
        year: target.year,
        options: {},
      });
      console.log(`[PayrollScheduler] Payroll completed for ${result.count} employees`);
    } catch (error) {
      console.error('[PayrollScheduler] Automatic payroll run failed:', error);
    } finally {
      schedulePayrollRun();
    }
  }, Math.min(delay, MAX_TIMEOUT));

  return timer;
};

module.exports = {
  schedulePayrollRun,
  getNextRun,
};
