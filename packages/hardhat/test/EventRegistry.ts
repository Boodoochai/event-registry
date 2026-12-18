import { expect } from "chai";
import { network } from "hardhat";

const { ethers, networkHelpers } = await network.create();

async function fixture() {
  const [, first, second] = await ethers.getSigners();
  const registry = await ethers.deployContract("EventRegistry");
  await registry.waitForDeployment();
  return { registry, first, second };
}

describe("EventRegistry", function () {
  it("регистрация изменяет только статус подписавшего и счётчик", async function () {
    const { registry, first, second } = await networkHelpers.loadFixture(fixture);
    expect(await registry.participantCount()).to.equal(0n);
    expect(await registry.isRegistered(first.address)).to.equal(false);
    await (await registry.connect(first).register()).wait();
    expect(await registry.participantCount()).to.equal(1n);
    expect(await registry.isRegistered(first.address)).to.equal(true);
    expect(await registry.isRegistered(second.address)).to.equal(false);
  });

  it("событие содержит отправителя и последовательный номер", async function () {
    const { registry, first, second } = await networkHelpers.loadFixture(fixture);
    await expect(registry.connect(first).register()).to.emit(registry, "Registered").withArgs(first.address, 1n);
    await expect(registry.connect(second).register()).to.emit(registry, "Registered").withArgs(second.address, 2n);
    expect(await registry.queryFilter(registry.filters.Registered())).to.have.length(2);
  });

  it("повторная запись отклоняется и сохраняет результат", async function () {
    const { registry, first } = await networkHelpers.loadFixture(fixture);
    await (await registry.connect(first).register()).wait();
    await expect(registry.connect(first).register()).to.be.revertedWith("Already registered");
    expect(await registry.participantCount()).to.equal(1n);
    expect(await registry.isRegistered(first.address)).to.equal(true);
    expect(await registry.queryFilter(registry.filters.Registered())).to.have.length(1);
  });
});
