import { expect } from 'chai';
import { ethers } from 'hardhat';

describe('CertificateSoulboundNFT', () => {
  const sampleHash = ethers.keccak256(ethers.toUtf8Bytes('certificate-payload-1'));

  async function deploy() {
    const [owner, learner, other] = await ethers.getSigners();
    const Factory = await ethers.getContractFactory('CertificateSoulboundNFT');
    const contract = await Factory.deploy();
    await contract.waitForDeployment();
    return { contract, owner, learner, other };
  }

  it('mints a certificate NFT and verifies by hash', async () => {
    const { contract, owner, learner } = await deploy();

    await expect(contract.mintCertificate(learner.address, sampleHash, 'ipfs://certificate/1'))
      .to.emit(contract, 'CertificateMinted')
      .withArgs(sampleHash, 1n, learner.address, owner.address, anyUint());

    const [exists, issuer, issuedAt, tokenId, recipient, tokenUri] = await contract.verifyCertificate(sampleHash);
    expect(exists).to.equal(true);
    expect(issuer).to.equal(owner.address);
    expect(issuedAt).to.be.gt(0n);
    expect(tokenId).to.equal(1n);
    expect(recipient).to.equal(learner.address);
    expect(tokenUri).to.equal('ipfs://certificate/1');

    expect(await contract.balanceOf(learner.address)).to.equal(1n);
    expect(await contract.ownerOf(1n)).to.equal(learner.address);
  });

  it('rejects duplicate hash minting', async () => {
    const { contract, learner } = await deploy();
    await contract.mintCertificate(learner.address, sampleHash, 'ipfs://certificate/1');
    await expect(
      contract.mintCertificate(learner.address, sampleHash, 'ipfs://certificate/1'),
    ).to.be.revertedWithCustomError(contract, 'AlreadyIssued');
  });

  it('only owner can mint', async () => {
    const { contract, learner, other } = await deploy();
    await expect(
      contract.connect(other).mintCertificate(learner.address, sampleHash, 'ipfs://certificate/1'),
    ).to.be.revertedWithCustomError(contract, 'NotOwner');
  });

  it('prevents transfer and approvals (soulbound)', async () => {
    const { contract, learner, other } = await deploy();
    await contract.mintCertificate(learner.address, sampleHash, 'ipfs://certificate/1');

    await expect(
      contract.connect(learner).transferFrom(learner.address, other.address, 1n),
    ).to.be.revertedWithCustomError(contract, 'Soulbound');
    await expect(
      contract.connect(learner).approve(other.address, 1n),
    ).to.be.revertedWithCustomError(contract, 'Soulbound');
  });

  it('can transfer ownership of contract admin', async () => {
    const { contract, owner, learner, other } = await deploy();
    await contract.transferOwnership(other.address);
    expect(await contract.owner()).to.equal(other.address);

    await expect(
      contract.mintCertificate(learner.address, sampleHash, 'ipfs://certificate/1'),
    ).to.be.revertedWithCustomError(contract, 'NotOwner');

    await contract.connect(other).mintCertificate(learner.address, sampleHash, 'ipfs://certificate/1');
    const [exists] = await contract.verifyCertificate(sampleHash);
    expect(exists).to.equal(true);
    void owner;
  });
});

function anyUint() {
  return (value: unknown) => typeof value === 'bigint' && value > 0n;
}
