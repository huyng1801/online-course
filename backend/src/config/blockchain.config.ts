import { registerAs } from '@nestjs/config';

export default registerAs('blockchain', () => ({
  enabled: (process.env.BLOCKCHAIN_ENABLED ?? 'false').toLowerCase() === 'true',
  rpcUrl: process.env.BLOCKCHAIN_RPC_URL ?? '',
  privateKey: process.env.BLOCKCHAIN_PRIVATE_KEY ?? '',
  contractAddress: process.env.CERTIFICATE_CONTRACT_ADDRESS ?? '',
  chainId: parseInt(process.env.BLOCKCHAIN_CHAIN_ID ?? '31337', 10),
}));
