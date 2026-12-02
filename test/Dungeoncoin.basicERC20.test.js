require('dotenv');
const { expect } = require('chai');
const TestHelper = require('../shared/helper');

let owner;
let user1;
let user2;
let user3;
let dungeonCoin;
let provider;

describe('DungeonCoin - Basic ERC20 functions', function () {
    before(async () => {
        [provider, owner, user1, user2, user3] = await TestHelper.setupProviderAndWallet();
    });

    beforeEach(async () => {
        [dungeonCoin] = await TestHelper.setupContractTesting(owner);
    });

    describe('DungeonCoin - ERC20 Token Info', async function () {
        it('Token name is ' + TestHelper.NAME, async () => {
            expect(await dungeonCoin.name()).to.equal(TestHelper.NAME);
        });
        it('Token symbol is ' + TestHelper.SYMBOLE, async () => {
            expect(await dungeonCoin.symbol()).to.equal(TestHelper.SYMBOL);
        });
        it('Token decimals is ' + TestHelper.DECIMALS, async () => {
            expect(await dungeonCoin.decimals()).to.equal(TestHelper.DECIMALS);
        });
        it('Supply verification for total supply as ' + TestHelper.TOTALSUPPLY, async () => {
            expect(await dungeonCoin.balanceOf(owner.address)).to.equal(TestHelper.TOTALSUPPLY);
            expect(await dungeonCoin.totalSupply()).to.equal(TestHelper.TOTALSUPPLY);
        });
    });

    describe('DungeonCoin - Allowance', async function () {
        const amountToApprove = 100;

        beforeEach(async () => {
            const amountToTransfer = 100;
            await dungeonCoin.connect(owner).transfer(user1.address, amountToTransfer);
        });
        it('Test approve()', async () => {
            await dungeonCoin.connect(user1).approve(user2.address, amountToApprove);
            expect((await dungeonCoin.allowance(user1.address, user2.address)).toString()).to.equal(
                amountToApprove.toString()
            );
        });
    });

    describe('DungeonCoin - transfer and transferFrom', async function () {
        const amountToTransfer = 100;

        it('Test transfer() / verify balanceOf owner is -1000', async () => {
            const originalBalance = await dungeonCoin.balanceOf(owner.address);

            await dungeonCoin.connect(owner).transfer(user2.address, amountToTransfer);

            expect(await dungeonCoin.balanceOf(owner.address)).to.equal(
                BigInt(originalBalance) - BigInt(amountToTransfer)
            );
            expect(await dungeonCoin.balanceOf(user2.address)).to.equal(BigInt(amountToTransfer));
        });

        it('Test transferFrom() / verify balance of owner is -1000', async () => {
            const originalOwnerBalance = await dungeonCoin.balanceOf(owner.address);
            const originalUser2Balance = await dungeonCoin.balanceOf(user2.address);

            await dungeonCoin.connect(owner).approve(user1.address, amountToTransfer);

            await dungeonCoin.connect(user1).transferFrom(
                owner.address,
                user2.address,
                amountToTransfer
            );

            expect(await dungeonCoin.balanceOf(owner.address)).to.equal(
                BigInt(originalOwnerBalance) - BigInt(amountToTransfer)
            );
            expect((await dungeonCoin.balanceOf(user2.address)).toString()).to.equal(
                BigInt(originalUser2Balance) + BigInt(amountToTransfer)
            );
        });
    });

    describe('DungeonCoin - burn', async function () {
        const amountToBurn = 100;

        it('Test burn() / verify balanceOf owner is -100', async () => {
            const originalBalance = await dungeonCoin.balanceOf(owner.address);

            await dungeonCoin.connect(owner).burn(amountToBurn);

            expect(await dungeonCoin.balanceOf(owner.address)).to.equal(
                BigInt(originalBalance) - BigInt(amountToBurn)
            );
        });
    });

    describe('DungeonCoin - Test expecting failure transfer and transferFrom', async function () {
        const amountToTransfer = 100;

        it('Test transfer() without balance', async () => {
            const originalUser1Balance = await dungeonCoin.balanceOf(user1.address);

            await expect(dungeonCoin.connect(user1).transfer(user2.address, amountToTransfer)).to.be.revertedWithCustomError(dungeonCoin, TestHelper.ErrorMessages.INSUFFICIENT_BALANCE_CODE);
            expect(await dungeonCoin.balanceOf(user1.address)).to.equal(BigInt(originalUser1Balance));
        });

        it('Test transferFrom() without allowance', async () => {
            const originalUser1Balance = await dungeonCoin.balanceOf(user1.address);
            const originalUser3Balance = await dungeonCoin.balanceOf(user3.address);

            await expect(dungeonCoin.connect(user1).transferFrom(
                user1.address,
                user3.address,
                amountToTransfer
            )).to.be.revertedWithCustomError(dungeonCoin, TestHelper.ErrorMessages.INSUFFICIENT_ALLOWANCE_CODE);
            expect(await dungeonCoin.balanceOf(user1.address)).to.equal(BigInt(originalUser1Balance));
            expect(await dungeonCoin.balanceOf(user3.address)).to.equal(BigInt(originalUser3Balance));
        });

        it('Test transferFrom() without balance', async () => {
            const originalUser1Balance = await dungeonCoin.balanceOf(user1.address);
            const originalUser3Balance = await dungeonCoin.balanceOf(user3.address);

            await dungeonCoin.connect(user1).approve(user2.address, amountToTransfer);

            await expect(dungeonCoin.connect(user2).transferFrom(
                user1.address,
                user3.address,
                amountToTransfer
            )).to.be.revertedWithCustomError(dungeonCoin, TestHelper.ErrorMessages.INSUFFICIENT_BALANCE_CODE);
            expect(await dungeonCoin.balanceOf(user1.address)).to.equal(BigInt(originalUser1Balance));
            expect(await dungeonCoin.balanceOf(user3.address)).to.equal(BigInt(originalUser3Balance));
        });

        it('Test 2x transferFrom() second transferFrom will fail due to remaining allowance to low', async () => {
            const originalOwnerBalance = await dungeonCoin.balanceOf(owner.address);
            const originalUser2Balance = await dungeonCoin.balanceOf(user2.address);

            await dungeonCoin.connect(owner).approve(user1.address, amountToTransfer);

            await dungeonCoin.connect(user1).transferFrom(
                owner.address,
                user2.address,
                amountToTransfer
            );

            expect(await dungeonCoin.balanceOf(owner.address)).to.equal(
                BigInt(originalOwnerBalance) - BigInt(amountToTransfer)
            );
            expect((await dungeonCoin.balanceOf(user2.address)).toString()).to.equal(
                BigInt(originalUser2Balance) + BigInt(amountToTransfer)
            );

            await expect(dungeonCoin.connect(user1).transferFrom(
                owner.address,
                user2.address,
                amountToTransfer
            )).to.be.revertedWithCustomError(dungeonCoin, TestHelper.ErrorMessages.INSUFFICIENT_ALLOWANCE_CODE);
        });
    });

    describe('DungeonCoin - Test expecting failure burn', async function () {
        const amountToBurn = 100;

        it('Test burn() without balance', async () => {
            const originalBalance = await dungeonCoin.balanceOf(owner.address);

            await expect(dungeonCoin.connect(user1).burn(amountToBurn)).to.be.revertedWithCustomError(dungeonCoin, TestHelper.ErrorMessages.INSUFFICIENT_BALANCE_CODE);

            expect(await dungeonCoin.balanceOf(owner.address)).to.equal(BigInt(originalBalance));
        });
    });
});
