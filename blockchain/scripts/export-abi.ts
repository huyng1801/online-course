import * as fs from 'fs';
import * as path from 'path';

/**
 * Copies the compiled CertificateSoulboundNFT ABI into backend and frontend so they can
 * stay in sync with the contract definition.
 */
function main() {
  const artifactPath = path.join(
    __dirname,
    '..',
    'artifacts',
    'contracts',
    'Certificate.sol',
    'CertificateSoulboundNFT.json',
  );
  if (!fs.existsSync(artifactPath)) {
    throw new Error(`Artifact not found: ${artifactPath}. Run "npm run compile" first.`);
  }
  const artifact = JSON.parse(fs.readFileSync(artifactPath, 'utf8'));
  const abi = artifact.abi;

  const targets = [
    path.join(__dirname, '..', '..', 'backend', 'src', 'blockchain', 'abi', 'CertificateSoulboundNFT.json'),
    path.join(__dirname, '..', '..', 'backend', 'src', 'blockchain', 'abi', 'Certificate.json'),
    path.join(__dirname, '..', '..', 'frontend', 'src', 'lib', 'blockchain', 'CertificateSoulboundNFT.json'),
    path.join(__dirname, '..', '..', 'frontend', 'src', 'lib', 'blockchain', 'Certificate.json'),
  ];

  for (const target of targets) {
    fs.mkdirSync(path.dirname(target), { recursive: true });
    fs.writeFileSync(target, JSON.stringify({ abi }, null, 2));
    console.log(`Wrote ABI -> ${target}`);
  }
}

main();
