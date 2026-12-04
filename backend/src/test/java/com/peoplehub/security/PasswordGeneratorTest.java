package com.peoplehub.security;

import static org.assertj.core.api.Assertions.assertThat;

import java.util.HashSet;
import java.util.Set;

import org.junit.jupiter.api.Test;

class PasswordGeneratorTest {

    @Test
    void everyPasswordHasTwelveCharactersWithAllThreeKinds() {
        for (int i = 0; i < 200; i++) {
            assertThat(PasswordGenerator.generate()).matches("^(?=.*[A-Z])(?=.*[a-z])(?=.*\\d).{12}$");
        }
    }

    @Test
    void generatedPasswordsMeetThePasswordPolicy() {
        for (int i = 0; i < 200; i++) {
            assertThat(PasswordGenerator.generate()).matches("^(?=.*[A-Za-z])(?=.*\\d).{10,72}$");
        }
    }

    @Test
    void passwordsDoNotRepeat() {
        Set<String> seen = new HashSet<>();
        for (int i = 0; i < 100; i++) {
            seen.add(PasswordGenerator.generate());
        }
        assertThat(seen).hasSize(100);
    }
}