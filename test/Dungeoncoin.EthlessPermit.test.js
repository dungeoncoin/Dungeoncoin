require('dotenv');
const { expect } = require('chai');
const { ethers, network } = require('hardhat');
const TestHelper = require('../shared/helper');
const SignHelper = require('../shared/signature');

let owner;
let user1;
let user2;
let user3;
let dungeonCoin;
let provider;

describe('DungeonCoin - Ethless Permit functions', function () {
    before(async () => {
        [provider, owner, user1, user2, user3] = await TestHelper.setupProviderAndWallet();
    });

    beforeEach(async () => {
        [dungeonCoin] = await TestHelper.setupContractTesting(owner);
    });

    describe('DungeonCoin - Regular Ethless Permit', async function () {
        const amountToPermit = 100;
        const amountToTransfer = 80;

        it('Test Ethless Permit', async () => {
            const amountToPermit = TestHelper.getRandomIntInRange(10, 200);
            await TestHelper.executePermitFlow(provider, dungeonCoin, owner, user3, user2, amountToPermit);
            expect(await dungeonCoin.allowance(owner.address, user3.address)).to.equal(amountToPermit);
        });

        it('Test Ethless Permit can override approve', async () => {
            const amountToPermit0 = TestHelper.getRandomIntInRange(10, 200);
            await dungeonCoin.approve(user2.address, amountToPermit0);
            const amountToPermit = amountToPermit0 - 10;
            await TestHelper.executePermitFlow(provider, dungeonCoin, owner, user3, user2, amountToPermit);
            expect(await dungeonCoin.allowance(owner.address, user3.address)).to.equal(amountToPermit);
        });

        it('Test Ethless Permit can be overridden by approve', async () => {
            const amountToPermit0 = TestHelper.getRandomIntInRange(10, 200);
            await TestHelper.executePermitFlow(provider, dungeonCoin, owner, user3, user2, amountToPermit0);
            const amountToPermit = amountToPermit0 - 10;
            await dungeonCoin.connect(owner).approve(user3.address, amountToPermit);
            expect(await dungeonCoin.allowance(owner.address, user3.address)).to.equal(amountToPermit);
        });

        it('Test Ethless Permit & transferFrom', async () => {
            const amountToPermit = TestHelper.getRandomIntInRange(10, 200);
            await TestHelper.executePermitFlow(provider, dungeonCoin, owner, user3, user2, amountToPermit);
            expect(await dungeonCoin.allowance(owner.address, user3.address)).to.equal(amountToPermit);

            const originalOwnerBalance = await dungeonCoin.balanceOf(owner.address);
            const originalUser1Balance = await dungeonCoin.balanceOf(user1.address);

            await dungeonCoin.connect(user3).transferFrom(
                owner.address,
                user1.address,
                amountToPermit
            );
            expect(await dungeonCoin.balanceOf(owner.address)).to.equal(
                BigInt(originalOwnerBalance) - BigInt(amountToPermit)
            );
            expect((await dungeonCoin.balanceOf(user1.address)).toString()).to.equal(
                BigInt(originalUser1Balance) + BigInt(amountToPermit)
            );
        });
    });

    describe('DungeonCoin - Test expecting failure Ethless Permit', async function () {

        it('Test Ethless Permit while reusing the same nonce (and signature) on the second permit', async () => {
            const amountToPermit = TestHelper.getRandomIntInRange(10, 200);
            await TestHelper.executePermitFlow(provider, dungeonCoin, owner, user3, user2, amountToPermit);
            expect(await dungeonCoin.allowance(owner.address, user3.address)).to.equal(amountToPermit);

            const originalOwnerBalance = await dungeonCoin.balanceOf(owner.address);
            const originalUser1Balance = await dungeonCoin.balanceOf(user1.address);

            await TestHelper.executePermitFlow(provider, dungeonCoin, owner, user3, user2, amountToPermit);
            expect(await dungeonCoin.allowance(owner.address, user3.address)).to.equal(amountToPermit);

            await dungeonCoin.connect(user3).transferFrom(
                owner.address,
                user1.address,
                amountToPermit
            );
            expect(await dungeonCoin.balanceOf(owner.address)).to.equal(
                BigInt(originalOwnerBalance) - BigInt(amountToPermit)
            );
            expect((await dungeonCoin.balanceOf(user1.address)).toString()).to.equal(
                BigInt(originalUser1Balance) + BigInt(amountToPermit)
            );
        });

        it('Test Ethless Permit & 2x transferFrom, the second one should fail as it will be higher than the remaining allowance', async () => {
            const amountToPermit = TestHelper.getRandomIntInRange(10, 200);
            await TestHelper.executePermitFlow(provider, dungeonCoin, owner, user3, user2, amountToPermit);
            expect(await dungeonCoin.allowance(owner.address, user3.address)).to.equal(amountToPermit);

            const originalOwnerBalance = await dungeonCoin.balanceOf(owner.address);
            const originalUser1Balance = await dungeonCoin.balanceOf(user1.address);

            await TestHelper.executePermitFlow(provider, dungeonCoin, owner, user3, user2, amountToPermit);
            expect(await dungeonCoin.allowance(owner.address, user3.address)).to.equal(amountToPermit);

            await dungeonCoin.connect(user3).transferFrom(
                owner.address,
                user1.address,
                amountToPermit
            );
            expect(await dungeonCoin.allowance(owner.address, user3.address)).to.equal(0);
            expect(await dungeonCoin.balanceOf(owner.address)).to.equal(
                BigInt(originalOwnerBalance) - BigInt(amountToPermit)
            );
            expect((await dungeonCoin.balanceOf(user1.address)).toString()).to.equal(
                BigInt(originalUser1Balance) + BigInt(amountToPermit)
            );
        });
    });
});
