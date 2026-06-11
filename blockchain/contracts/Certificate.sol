// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

/**
 * @title CertificateSoulboundNFT
 * @notice Issues non-transferable (soulbound) NFT certificates and keeps
 *         a hash -> certificate mapping for public verification.
 */
contract CertificateSoulboundNFT {
    struct Record {
        bool exists;
        address issuer;
        uint256 issuedAt;
        uint256 tokenId;
        address recipient;
        string tokenUri;
    }

    string public constant name = "Online Course Certificate";
    string public constant symbol = "OCCERT";

    address public owner;
    uint256 private _nextTokenId = 1;

    mapping(bytes32 => Record) private _records;
    mapping(uint256 => address) private _owners;
    mapping(address => uint256) private _balances;
    mapping(uint256 => string) private _tokenUris;

    event Transfer(address indexed from, address indexed to, uint256 indexed tokenId);
    event CertificateMinted(
        bytes32 indexed hash,
        uint256 indexed tokenId,
        address indexed recipient,
        address issuer,
        uint256 issuedAt
    );
    event OwnershipTransferred(address indexed previousOwner, address indexed newOwner);

    error NotOwner();
    error AlreadyIssued();
    error ZeroAddress();
    error ZeroHash();
    error Soulbound();
    error NonexistentToken();

    modifier onlyOwner() {
        if (msg.sender != owner) revert NotOwner();
        _;
    }

    constructor() {
        owner = msg.sender;
        emit OwnershipTransferred(address(0), msg.sender);
    }

    /**
     * @notice Mints a soulbound certificate NFT and anchors the certificate hash.
     */
    function mintCertificate(
        address recipient,
        bytes32 hash,
        string calldata tokenUri
    ) external onlyOwner returns (uint256 tokenId) {
        if (recipient == address(0)) revert ZeroAddress();
        if (hash == bytes32(0)) revert ZeroHash();
        if (_records[hash].exists) revert AlreadyIssued();

        tokenId = _nextTokenId;
        _nextTokenId += 1;

        _owners[tokenId] = recipient;
        _balances[recipient] += 1;
        _tokenUris[tokenId] = tokenUri;

        _records[hash] = Record({
            exists: true,
            issuer: msg.sender,
            issuedAt: block.timestamp,
            tokenId: tokenId,
            recipient: recipient,
            tokenUri: tokenUri
        });

        emit Transfer(address(0), recipient, tokenId);
        emit CertificateMinted(hash, tokenId, recipient, msg.sender, block.timestamp);
    }

    /**
     * @notice Returns verification metadata for a certificate hash.
     */
    function verifyCertificate(bytes32 hash)
        external
        view
        returns (
            bool exists,
            address issuer,
            uint256 issuedAt,
            uint256 tokenId,
            address recipient,
            string memory tokenUri
        )
    {
        Record memory r = _records[hash];
        return (r.exists, r.issuer, r.issuedAt, r.tokenId, r.recipient, r.tokenUri);
    }

    function ownerOf(uint256 tokenId) external view returns (address) {
        address tokenOwner = _owners[tokenId];
        if (tokenOwner == address(0)) revert NonexistentToken();
        return tokenOwner;
    }

    function balanceOf(address account) external view returns (uint256) {
        if (account == address(0)) revert ZeroAddress();
        return _balances[account];
    }

    function tokenURI(uint256 tokenId) external view returns (string memory) {
        if (_owners[tokenId] == address(0)) revert NonexistentToken();
        return _tokenUris[tokenId];
    }

    /**
     * @notice Soulbound protection: all transfer/approval operations are disabled.
     */
    function transferFrom(address, address, uint256) external pure {
        revert Soulbound();
    }

    function safeTransferFrom(address, address, uint256) external pure {
        revert Soulbound();
    }

    function safeTransferFrom(address, address, uint256, bytes calldata) external pure {
        revert Soulbound();
    }

    function approve(address, uint256) external pure {
        revert Soulbound();
    }

    function setApprovalForAll(address, bool) external pure {
        revert Soulbound();
    }

    function getApproved(uint256) external pure returns (address) {
        return address(0);
    }

    function isApprovedForAll(address, address) external pure returns (bool) {
        return false;
    }

    /**
     * @notice Transfers contract ownership.
     */
    function transferOwnership(address newOwner) external onlyOwner {
        if (newOwner == address(0)) revert ZeroAddress();
        emit OwnershipTransferred(owner, newOwner);
        owner = newOwner;
    }
}
