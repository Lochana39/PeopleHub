package com.peoplehub.security;

import java.util.List;

import org.springframework.core.convert.converter.Converter;
import org.springframework.security.authentication.AbstractAuthenticationToken;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.stereotype.Component;

import com.peoplehub.entity.User;
import com.peoplehub.repository.UserRepository;

@Component
public class PeopleHubJwtAuthenticationConverter implements Converter<Jwt, AbstractAuthenticationToken> {

    private final UserRepository userRepository;

    public PeopleHubJwtAuthenticationConverter(UserRepository userRepository) {
        this.userRepository = userRepository;
    }

    @Override
    public AbstractAuthenticationToken convert(Jwt jwt) {
        Number uid = jwt.getClaim("uid");
        if (uid == null) {
            throw new BadCredentialsException("Token has no user id");
        }

        User user = userRepository.findByIdWithEmployee(uid.longValue())
                .filter(User::isActive)
                .orElseThrow(() -> new BadCredentialsException("Account is not active"));

        return new PeopleHubAuthenticationToken(jwt,
                List.of(new SimpleGrantedAuthority("ROLE_" + user.getRole().name())),
                user.getEmail(),
                user.getId(),
                user.getEmployee().getId(),
                user.getRole(),
                user.isMustChangePassword());
    }
}