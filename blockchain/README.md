# Blockchain — Building Online Course Website System Using Blockchain Technology

Smart contract `Certificate.sol` chứa `CertificateSoulboundNFT`, dùng để mint chứng chỉ NFT không thể chuyển nhượng (soulbound) và verify công khai theo hash.

## Cấu trúc

```
contracts/Certificate.sol     # CertificateSoulboundNFT
scripts/deploy.ts             # deploy + lưu địa chỉ vào deployments/<network>.json
scripts/export-abi.ts         # copy ABI sang backend & frontend
test/Certificate.test.ts      # unit tests (mint / verify / soulbound / ownership)
hardhat.config.ts             # cấu hình network: hardhat, localhost (31337), sepolia
```

## Cài đặt

```bash
cd blockchain
npm install
cp .env.example .env
```

## Compile & test

```bash
npm run compile
npm test
```

## Chạy node local + deploy

Terminal 1:
```bash
npm run node
```

Terminal 2:
```bash
npm run deploy:local
npm run export-abi
```

Sau khi deploy, copy địa chỉ trong `deployments/localhost.json` vào `backend/.env`:

```
CERTIFICATE_CONTRACT_ADDRESS=0x...
BLOCKCHAIN_RPC_URL=http://127.0.0.1:8545
BLOCKCHAIN_PRIVATE_KEY=<private key của account[0] do hardhat node in ra>
BLOCKCHAIN_ENABLED=true
BLOCKCHAIN_CHAIN_ID=31337
```

## Deploy lên Sepolia

Đảm bảo `.env` có `SEPOLIA_RPC_URL` và `BLOCKCHAIN_PRIVATE_KEY` (ví test có ETH testnet):

```bash
npm run deploy:sepolia
```

## API contract

| Hàm | Mô tả |
| --- | --- |
| `mintCertificate(address recipient, bytes32 hash, string tokenUri)` | Owner mint soulbound certificate NFT + ghi hash verify. |
| `verifyCertificate(bytes32 hash)` | View. Trả `(exists, issuer, issuedAt, tokenId, recipient, tokenUri)`. |
| `transferOwnership(address newOwner)` | Chuyển quyền owner sang ví khác. |

Sự kiện `CertificateMinted(bytes32 indexed hash, uint256 indexed tokenId, address indexed recipient, address issuer, uint256 issuedAt)` dùng để index off-chain.
