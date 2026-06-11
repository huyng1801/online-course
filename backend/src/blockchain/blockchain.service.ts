import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Contract, JsonRpcProvider, Wallet } from 'ethers';

/**
 * Minimal ABI of the certificate soulbound contract used for minting and verification.
 */
const CERTIFICATE_ABI = [
  'function mintCertificate(address recipient, bytes32 hash, string tokenUri) external returns (uint256)',
  'function verifyCertificate(bytes32 hash) external view returns (bool,address,uint256,uint256,address,string)',
] as const;

export interface MintResult {
  txHash: string | null;
  tokenId: string | null;
  contractAddress: string | null;
  onChain: boolean;
}

export interface VerifyResult {
  exists: boolean;
  issuer?: string;
  timestamp?: number;
  tokenId?: string;
  recipient?: string;
  tokenUri?: string;
  contractAddress?: string;
  onChain: boolean;
}

@Injectable()
export class BlockchainService implements OnModuleInit {
  private readonly logger = new Logger(BlockchainService.name);
  private contract: Contract | null = null;
  private enabled = false;
  private signerAddress: string | null = null;
  private contractAddress: string | null = null;

  constructor(private readonly config: ConfigService) {}

  onModuleInit(): void {
    const enabled = this.config.get<boolean>('blockchain.enabled') ?? false;
    if (!enabled) {
      this.logger.warn('Blockchain integration disabled (BLOCKCHAIN_ENABLED=false). Running in stub mode.');
      return;
    }

    const rpcUrl = this.config.get<string>('blockchain.rpcUrl');
    const privateKey = this.config.get<string>('blockchain.privateKey');
    const contractAddress = this.config.get<string>('blockchain.contractAddress');

    if (!rpcUrl || !privateKey || !contractAddress) {
      this.logger.error('Blockchain enabled but configuration is incomplete; falling back to stub mode.');
      return;
    }

    try {
      const provider = new JsonRpcProvider(rpcUrl);
      const wallet = new Wallet(privateKey, provider);
      this.contract = new Contract(contractAddress, CERTIFICATE_ABI, wallet);
      this.enabled = true;
      this.signerAddress = wallet.address;
      this.contractAddress = contractAddress;
      this.logger.log(`Blockchain integration ready at contract ${contractAddress}`);
    } catch (err) {
      this.logger.error(`Failed to initialise blockchain: ${String(err)}`);
    }
  }

  isEnabled(): boolean {
    return this.enabled;
  }

  getContractAddress(): string | null {
    return this.contractAddress;
  }

  async mintCertificate(input: {
    hashHex: string;
    recipient?: string;
    tokenUri?: string;
  }): Promise<MintResult> {
    if (!this.enabled || !this.contract) {
      return {
        txHash: null,
        tokenId: null,
        contractAddress: this.contractAddress,
        onChain: false,
      };
    }

    const recipient = input.recipient ?? this.signerAddress;
    if (!recipient) {
      throw new Error('Không có ví nhận để mint NFT');
    }

    const tx = await this.contract.mintCertificate(
      recipient,
      this.toBytes32(input.hashHex),
      input.tokenUri ?? '',
    );
    const receipt = await tx.wait();

    const verify = await this.verifyCertificate(input.hashHex);

    return {
      txHash: receipt?.hash ?? tx.hash,
      tokenId: verify.tokenId ?? null,
      contractAddress: this.contractAddress,
      onChain: true,
    };
  }

  /**
   * Backward compatibility alias for older call sites.
   */
  async issueCertificate(hashHex: string): Promise<MintResult> {
    return this.mintCertificate({ hashHex, recipient: this.signerAddress ?? undefined, tokenUri: '' });
  }

  async verifyCertificate(hashHex: string): Promise<VerifyResult> {
    if (!this.enabled || !this.contract) {
      return { exists: false, onChain: false, contractAddress: this.contractAddress ?? undefined };
    }
    const result = (await this.contract.verifyCertificate(this.toBytes32(hashHex))) as readonly [
      boolean,
      string,
      bigint,
      bigint,
      string,
      string,
    ];
    const [exists, issuer, timestamp, tokenId, recipient, tokenUri] = result;
    return {
      exists,
      issuer,
      timestamp: Number(timestamp),
      tokenId: exists ? tokenId.toString() : undefined,
      recipient: exists ? recipient : undefined,
      tokenUri: exists ? tokenUri : undefined,
      contractAddress: this.contractAddress ?? undefined,
      onChain: true,
    };
  }

  private toBytes32(hashHex: string): string {
    const value = hashHex.startsWith('0x') ? hashHex : `0x${hashHex}`;
    if (value.length !== 66) {
      throw new Error(`Invalid bytes32 hash: expected 66 chars, got ${value.length}`);
    }
    return value;
  }
}

