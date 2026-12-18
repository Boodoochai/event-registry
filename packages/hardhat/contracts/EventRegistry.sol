// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

/// @notice Локальный учебный пример. Один экземпляр соответствует одному мероприятию.
contract EventRegistry {
    mapping(address => bool) private registrations;
    uint256 private total;

    /// @param number Порядковый номер регистрации, начиная с 1.
    event Registered(address indexed participant, uint256 number);

    function participantCount() external view returns (uint256) {
        return total;
    }

    function isRegistered(address participant) external view returns (bool) {
        return registrations[participant];
    }

    /// @notice Адрес подписанта может записать только себя и только один раз.
    function register() external {
        require(!registrations[msg.sender], "Already registered");
        registrations[msg.sender] = true;
        total += 1;
        emit Registered(msg.sender, total);
    }
}
