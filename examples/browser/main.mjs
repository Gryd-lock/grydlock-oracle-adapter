/* global document */
import { createSorobanOracle, GRYDLOCK_TESTNET, OracleError } from 'grydlock-oracle-adapter';

const oracle = createSorobanOracle({ ...GRYDLOCK_TESTNET, environment: 'development' });
const output = document.querySelector('pre');
const button = document.querySelector('button');
document.querySelector('form').onsubmit = async (event) => {
  event.preventDefault();
  if (button.disabled) return;
  button.disabled = true;
  output.textContent = 'Checking…';
  try {
    const id = document.querySelector('input').value.trim();
    const { score, cacheStatus, ledgerSequence, contractId } = await oracle.getScoreDetailed(id);
    output.textContent = JSON.stringify(
      { id, score, cacheStatus, ledgerSequence, contractId },
      null,
      2,
    );
  } catch (error) {
    output.textContent = error instanceof OracleError ? error.code : 'Lookup failed';
  } finally {
    button.disabled = false;
  }
};
